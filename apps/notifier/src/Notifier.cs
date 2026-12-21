using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using System.Security.Cryptography;
using Microsoft.Win32;

namespace EventFlowNotifier {
 public class EventItem { public string Key {get;set;} public string Title {get;set;} public string Detail {get;set;} public string When {get;set;} }
 public class Settings {
  public string Project {get;set;} public string Refresh {get;set;} public string Email {get;set;} public string Uid {get;set;}
  public Dictionary<string,string> Cursors {get;set;} public List<EventItem> History {get;set;}
  public bool Remember {get;set;} public bool Sound {get;set;} public bool Paused {get;set;} public int Interval {get;set;}
  public Settings(){ Cursors=new Dictionary<string,string>(); History=new List<EventItem>(); Interval=60; Remember=true; Sound=true; }
 }
 public class ApiError : Exception { public int Code; public ApiError(int code,string msg):base(msg){Code=code;} }
 public static class Data {
  public static readonly JavaScriptSerializer Json=new JavaScriptSerializer {MaxJsonLength=16777216};
  public static Dictionary<string,object> Obj(object x){return x as Dictionary<string,object> ?? new Dictionary<string,object>();}
  public static object Get(object x,string k){object v;return Obj(x).TryGetValue(k,out v)?v:null;}
  public static string S(object o,string k){return Convert.ToString(Get(o,k),CultureInfo.InvariantCulture)??"";}
  public static object[] Arr(object x){return x as object[] ?? (x is System.Collections.ArrayList?((System.Collections.ArrayList)x).ToArray():new object[0]);}
  public static object Field(object d,string f){return Get(Get(d,"fields"),f);}
  public static string FieldS(object d,string f){return S(Field(d,f),"stringValue");}
  public static string Stamp(object d,string f){return S(Field(d,f),"timestampValue");}
  public static long Number(object d,string f){long n;return Int64.TryParse(S(Field(d,f),"integerValue"),out n)?n:0;}
  public static string[] Strings(object d,string f){return Arr(Get(Get(Field(d,f),"arrayValue"),"values")).Select(x=>S(x,"stringValue")).ToArray();}
  public static bool Active(object d){return S(Field(d,"ativo"),"booleanValue").Equals("True",StringComparison.OrdinalIgnoreCase);}
  public static string Money(long n){return (n/100m).ToString("C",CultureInfo.GetCultureInfo("pt-BR"));}
  public static string LocalTime(string s){var d=Time(s);return d!=DateTimeOffset.MinValue?d.ToLocalTime().ToString("dd/MM HH:mm",CultureInfo.GetCultureInfo("pt-BR")):"";}
  public static string Person(object d){var n=Strings(d,"nomes");long i=Number(d,"pessoa");return i==-1?String.Join(" e ",n):i>=0&&i<n.Length?n[i]:"Convidado";}
  public static string Presence(object d){var n=Strings(d,"nomes");var r=Strings(d,"respostas");var items=new List<string>();for(int i=0;i<Math.Min(n.Length,r.Length);i++){if(r[i]=="confirmado")items.Add(n[i]+" — vai");else if(r[i]=="recusado")items.Add(n[i]+" — não vai");}return String.Join("; ",items);}
  public static DateTimeOffset Time(string s){DateTimeOffset t;string normalized=System.Text.RegularExpressions.Regex.Replace(s??"",@"(\.\d{7})\d+(?=Z|[+-])","$1");return DateTimeOffset.TryParse(normalized,CultureInfo.InvariantCulture,DateTimeStyles.AssumeUniversal,out t)?t:DateTimeOffset.MinValue;}
 }
 public sealed class Firebase {
  static string Key { get { return AppConfig.FirebaseField("apiKey"); } }
  static string Root { get { return "https://firestore.googleapis.com/v1/projects/"+Uri.EscapeDataString(AppConfig.FirebaseField("projectId"))+"/databases/(default)/documents"; } }
  string token=""; DateTime expires=DateTime.MinValue;
  readonly Settings state;
  public Firebase(Settings s){state=s;}
  public void End(){token=""; expires=DateTime.MinValue;}
  object Request(string method,string url,string body,string contentType,bool authenticated) {
   var r=(HttpWebRequest)WebRequest.Create(url);r.Method=method;r.Timeout=15000;r.ReadWriteTimeout=15000;r.AllowAutoRedirect=false;r.Accept="application/json";
   if(authenticated)r.Headers[HttpRequestHeader.Authorization]="Bearer "+token;
   try{
    if(body!=null){r.ContentType=contentType;var b=Encoding.UTF8.GetBytes(body);r.ContentLength=b.Length;using(var stream=r.GetRequestStream())stream.Write(b,0,b.Length);}
    using(var response=(HttpWebResponse)r.GetResponse())using(var reader=new StreamReader(response.GetResponseStream(),Encoding.UTF8))return Data.Json.DeserializeObject(reader.ReadToEnd());
   }catch(WebException e){
    var resp=e.Response as HttpWebResponse; if(resp==null)throw new ApiError(0,"Sem conexão com o Firebase. Tentaremos novamente.");
    int code=(int)resp.StatusCode;string msg="";using(resp)using(var reader=new StreamReader(resp.GetResponseStream())){try{msg=Data.S(Data.Get(Data.Json.DeserializeObject(reader.ReadToEnd()),"error"),"message");}catch{}}
    if(code==429||code==503||code==500)throw new ApiError(code,"Firebase temporariamente indisponível ou limite de uso atingido.");
    if(code==403)throw new ApiError(code,"Acesso negado. Confira se a conta continua ativa como administrador.");
    if(msg.Contains("INVALID_LOGIN_CREDENTIALS")||msg.Contains("INVALID_PASSWORD")||msg.Contains("EMAIL_NOT_FOUND"))throw new ApiError(code,"E-mail ou senha incorretos.");
    if(msg.Contains("TOKEN_EXPIRED")||msg.Contains("INVALID_REFRESH_TOKEN")||msg.Contains("USER_DISABLED")||msg.Contains("USER_NOT_FOUND"))throw new ApiError(401,"Sessão expirada ou conta desativada. Entre novamente.");
    throw new ApiError(code,"Não foi possível concluir a comunicação com o Firebase (HTTP "+code+").");
   }
  }
  void Token(object o,bool fresh){
   token=Data.S(o,fresh?"idToken":"id_token");string refresh=Data.S(o,fresh?"refreshToken":"refresh_token");string uid=Data.S(o,fresh?"localId":"user_id");
   if(String.IsNullOrEmpty(token)||String.IsNullOrEmpty(refresh)||String.IsNullOrEmpty(uid))throw new ApiError(401,"Sessão inválida.");
   if(!fresh&&uid!=state.Uid)throw new ApiError(401,"A sessão não corresponde à conta original.");
   state.Refresh=refresh;state.Uid=uid;int seconds; if(!Int32.TryParse(Data.S(o,fresh?"expiresIn":"expires_in"),out seconds))seconds=3600;expires=DateTime.UtcNow.AddSeconds(Math.Max(60,seconds-120));
  }
  public void Login(string email,string password) {
   state.Project=AppConfig.FirebaseField("projectId");
   var body=Data.Json.Serialize(new{email=email,password=password,returnSecureToken=true});
   var o=Request("POST","https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key="+Key,body,"application/json",false);Token(o,true);Verify();state.Email=email;
  }
  public void Ensure(){if(state.Project!=AppConfig.FirebaseField("projectId"))throw new ApiError(401,"Project changed. Sign in again.");if(token!=""&&DateTime.UtcNow<expires)return;if(String.IsNullOrEmpty(state.Refresh))throw new ApiError(401,"Entre novamente.");
   var o=Request("POST","https://securetoken.googleapis.com/v1/token?key="+Key,"grant_type=refresh_token&refresh_token="+Uri.EscapeDataString(state.Refresh),"application/x-www-form-urlencoded",false);Token(o,false);try{Verify();}catch{End();throw;}}
  public void Verify(){object d;try{d=Request("GET",Root+"/administradores/"+Uri.EscapeDataString(state.Uid),null,null,true);}catch(ApiError e){if(e.Code==404)throw new ApiError(403,"Esta conta não é administradora ativa.");throw;}if(!Data.Active(d))throw new ApiError(403,"Esta conta não é administradora ativa.");}
  public object Gift(string id){if(String.IsNullOrEmpty(id)||id.Length>200)return null;try{return Request("GET",Root+"/presentes/"+Uri.EscapeDataString(id),null,null,true);}catch(ApiError e){if(e.Code==404)return null;throw;}}
  // A consulta usa o relógio do servidor. Cada fluxo tem seu próprio marcador.
  public object[] Query(string collection,string field,string cursor){
   var q=new {structuredQuery=new {from=new[]{new{collectionId=collection}},where=new {fieldFilter=new {field=new {fieldPath=field},op="GREATER_THAN",value=new {timestampValue=cursor}}}}};
   return Data.Arr(Request("POST",Root+":runQuery",Data.Json.Serialize(q),"application/json",true));
  }
 }
 public static class AppConfig {
  const string DefaultPanel="http://127.0.0.1:4173/admin.html";
  static readonly string PathName=Path.Combine(Store.Dir,"notificador-config.json");
  static Dictionary<string,object> Read(){try{return Data.Obj(Data.Json.DeserializeObject(File.ReadAllText(PathName,Encoding.UTF8)));}catch{return new Dictionary<string,object>();}}
  public static string FirebaseField(string name){string value=Data.S(Data.Get(Read(),"firebase"),name);if(String.IsNullOrWhiteSpace(value)||value.StartsWith("YOUR_"))throw new Exception("Configure firebase."+name+" in notificador-config.json.");return value;}
  public static string Panel(){string candidate=Data.S(Read(),"painel");Uri u;if(Uri.TryCreate(candidate,UriKind.Absolute,out u)&&(u.Scheme=="https"||(u.Scheme=="http"&&u.IsLoopback))&&String.IsNullOrEmpty(u.UserInfo))return u.AbsoluteUri;return DefaultPanel;}
  public static string Gift(long id){return Data.S(Data.Get(Read(),"presentes"),id.ToString(CultureInfo.InvariantCulture));}
 }
 public sealed class MonitorCore {
  public const string Future="9999-01-01T00:00:00Z";
  public static readonly string[][] Streams={
   new[]{"rsvp","respondidoEm","rsvp"},new[]{"presentes","criadoEm","gift"},new[]{"presentes","informadoEm","reported"},new[]{"historicoPresentes","criadoEm","history"}
  };
  static readonly string[] Catalog={"","A little help","Wardrobe truce","Half the bed","Extra photo storage","Marriage survival course","Dinner without checking the price","Groceries for married life","VIP buffet access","Blessed contribution","Honeymoon investor"};
  public static string GiftName(object d){long id=Data.Number(d,"presenteId");string configured=AppConfig.Gift(id);return configured!=""?configured:(id>0&&id<Catalog.Length?Catalog[id]:"Presente");}
  static string Description(object d,long value){return Data.Person(d)+" · "+GiftName(d)+" · "+Data.Money(value);}
  public static EventItem ConvertEvent(string kind,object d,string field,Func<string,object> giftLookup){
   var stamp=Data.Stamp(d,field);string name=Data.S(d,"name"); if(stamp==""||name=="")return null;
   var e=new EventItem{Key=kind+"|"+name+"|"+stamp,When=stamp};
   if(kind=="rsvp"){e.Title="Resposta de presença atualizada"; e.Detail=Data.Presence(d);if(e.Detail=="")return null;}
   else if(kind=="gift"){e.Title="Novo presente escolhido"; e.Detail=Description(d,Data.Number(d,"valorCentavos"));}
   else if(kind=="reported"){e.Title="Pagamento informado";e.Detail=Description(d,Data.Number(d,"valorCentavos"))+" · confira o extrato.";}
   else if(kind=="history"){
    string action=Data.FieldS(d,"acao");if(action=="recebido")e.Title="Recebimento confirmado no painel";else if(action=="cancelado")e.Title="Registro de presente cancelado";else if(action=="pendente")e.Title="Registro de presente reaberto";else return null;
    object gift=giftLookup(Data.FieldS(d,"giftId"));e.Detail=gift==null?"Registro de presente · "+Data.Money(Data.Number(d,"valorNovo")):Description(gift,action=="recebido"?Data.Number(d,"valorNovo"):Data.Number(gift,"valorCentavos"));
   }else return null;
   return e;
  }
  public static string Watermark(object[] rows){string w="";foreach(var row in rows){string t=Data.S(row,"readTime");if(t!=""&&(w==""||Data.Time(t)<Data.Time(w)))w=t;}if(w=="")throw new Exception("Firebase não retornou o marcador de leitura.");return w;}
  public static List<EventItem> Poll(Firebase api,Settings s){
   api.Ensure();var found=new List<EventItem>();var cursors=new Dictionary<string,string>(s.Cursors);var known=new HashSet<string>(s.History.Select(x=>x.Key));
   foreach(var stream in Streams){
    string prev;bool first=!cursors.TryGetValue(stream[2],out prev);var rows=api.Query(stream[0],stream[1],first?Future:prev);
    string next=Watermark(rows);
    if(!first)foreach(var row in rows){var d=Data.Get(row,"document");if(d==null)continue;var e=ConvertEvent(stream[2],d,stream[1],api.Gift);if(e!=null&&known.Add(e.Key))found.Add(e);}
    cursors[stream[2]]=next;
   }
   s.Cursors=cursors;return found.OrderBy(e=>Data.Time(e.When)).ToList();
  }
 }
 public static class Store {
  public static readonly string Dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"EventFlowNotifier");
  static readonly string FileName=Path.Combine(Dir,"sessao.bin");
  public static Settings Load(){try{if(!File.Exists(FileName))return new Settings();byte[] clear=ProtectedData.Unprotect(File.ReadAllBytes(FileName),null,DataProtectionScope.CurrentUser);try{var s=Data.Json.Deserialize<Settings>(Encoding.UTF8.GetString(clear));if(s.History==null)s.History=new List<EventItem>();if(s.Cursors==null)s.Cursors=new Dictionary<string,string>();if(s.Interval<30||s.Interval>300)s.Interval=60;return s;}finally{Array.Clear(clear,0,clear.Length);}}catch{return new Settings();}}
  public static void Save(Settings s){
   Directory.CreateDirectory(Dir);string refresh=s.Refresh;List<EventItem> history=s.History;var cursors=s.Cursors;string uid=s.Uid;byte[] clear=null;
   try{if(!s.Remember){s.Refresh="";s.Uid="";s.History=new List<EventItem>();s.Cursors=new Dictionary<string,string>();}clear=Encoding.UTF8.GetBytes(Data.Json.Serialize(s));var secret=ProtectedData.Protect(clear,null,DataProtectionScope.CurrentUser);string tmp=FileName+".tmp";File.WriteAllBytes(tmp,secret);if(File.Exists(FileName))File.Replace(tmp,FileName,null);else File.Move(tmp,FileName);}
   finally{s.Refresh=refresh;s.Uid=uid;s.History=history;s.Cursors=cursors;if(clear!=null)Array.Clear(clear,0,clear.Length);}
  }
  public static bool Startup(){using(var k=Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run"))return k!=null&&k.GetValue("EventFlowNotifier")!=null;}
  public static void Startup(bool enabled){using(var k=Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run")){if(enabled)k.SetValue("EventFlowNotifier","\""+Application.ExecutablePath+"\" --background");else k.DeleteValue("EventFlowNotifier",false);}}
 }
 public sealed class MainWindow:Form{
  readonly Color olive=Color.FromArgb(101,109,77), cream=Color.FromArgb(247,245,238), ink=Color.FromArgb(49,44,36);
  readonly Settings state=Store.Load();Firebase api;bool busy,exit,connected; readonly bool background;
  System.Windows.Forms.Timer clock=new System.Windows.Forms.Timer();NotifyIcon tray; ToolStripMenuItem pauseItem;
  TextBox email,pwd;CheckBox remember,sound,autostart,pause;ComboBox interval;Label status,session;Button login,logout,check,clear;ListView history;Panel loginPanel,monitorPanel;
  public MainWindow(bool bg){background=bg;api=new Firebase(state);Text="EventFlow | Notificador";Size=new Size(770,630);MinimumSize=new Size(650,590);StartPosition=FormStartPosition.CenterScreen;BackColor=cream;ForeColor=ink;Font=new Font("Segoe UI",10);AutoScaleMode=AutoScaleMode.Dpi;Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
   Build();tray=new NotifyIcon{Icon=Icon,Text="EventFlow • Notificador",Visible=true};var menu=new ContextMenuStrip();menu.Items.Add("Abrir notificações",null,(x,y)=>ShowWindow());menu.Items.Add("Abrir painel",null,(x,y)=>OpenPanel());pauseItem=new ToolStripMenuItem("Silenciar alertas"){CheckOnClick=true,Checked=state.Paused};pauseItem.CheckedChanged+=(x,y)=>{pause.Checked=pauseItem.Checked;};menu.Items.Add(pauseItem);menu.Items.Add("Sair do aplicativo",null,(x,y)=>{exit=true;Close();});tray.ContextMenuStrip=menu;tray.DoubleClick+=(x,y)=>ShowWindow();tray.BalloonTipClicked+=(x,y)=>ShowWindow();clock.Tick+=async(x,y)=>await Poll();clock.Interval=state.Interval*1000;clock.Start();FormClosing+=(x,y)=>{if(!exit&&y.CloseReason==CloseReason.UserClosing){y.Cancel=true;Hide();}else{clock.Stop();tray.Visible=false;tray.Dispose();}};Shown+=async(x,y)=>{if(!String.IsNullOrEmpty(state.Refresh)){if(background)Hide();await Poll();}else{SetConnected(false);status.Text="Entre com a conta administrativa do casamento.";}};RenderHistory();SetConnected(false);
  }
  Label L(string t,int size,bool bold){return new Label{Text=t,AutoSize=true,Font=new Font("Segoe UI",size,bold?FontStyle.Bold:FontStyle.Regular),ForeColor=ink,Margin=new Padding(2,6,2,4)};}
  Button B(string t,bool primary,EventHandler f){var b=new Button{Text=t,AutoSize=true,Height=34,FlatStyle=FlatStyle.Flat,BackColor=primary?olive:Color.White,ForeColor=primary?Color.White:ink,Padding=new Padding(10,4,10,4),Margin=new Padding(2,4,8,4)};b.FlatAppearance.BorderColor=olive;b.Click+=f;return b;}
  FlowLayoutPanel Row(){return new FlowLayoutPanel{Dock=DockStyle.Top,AutoSize=true,WrapContents=true,Padding=new Padding(0,4,0,4),BackColor=cream};}
  void Build(){
   var root=new TableLayoutPanel{Dock=DockStyle.Fill,Padding=new Padding(20),ColumnCount=1,RowCount=6,BackColor=cream};Controls.Add(root);
   root.RowStyles.Add(new RowStyle(SizeType.AutoSize));root.RowStyles.Add(new RowStyle(SizeType.AutoSize));root.RowStyles.Add(new RowStyle(SizeType.AutoSize));root.RowStyles.Add(new RowStyle(SizeType.AutoSize));root.RowStyles.Add(new RowStyle(SizeType.Percent,100));root.RowStyles.Add(new RowStyle(SizeType.AutoSize));
   var header=new FlowLayoutPanel{Dock=DockStyle.Fill,AutoSize=true,FlowDirection=FlowDirection.TopDown,WrapContents=false,Padding=new Padding(0,0,0,8)};header.Controls.Add(L("EVENTFLOW",22,true));header.Controls.Add(L("Notificações do casamento · Event operations",10,false));root.Controls.Add(header,0,0);
   var sr=Row();session=L("Não conectado",10,true);status=L("Aguardando login",10,false);status.MaximumSize=new Size(600,0);sr.Controls.Add(session);sr.Controls.Add(status);root.Controls.Add(sr,0,1);
   loginPanel=new Panel{Dock=DockStyle.Fill,AutoSize=true,AutoSizeMode=AutoSizeMode.GrowAndShrink};var logRow=Row();email=new TextBox{Width=255,Text=state.Email??"",Margin=new Padding(4,8,4,4)};pwd=new TextBox{Width=155,UseSystemPasswordChar=true,Margin=new Padding(4,8,4,4)};remember=new CheckBox{Text="Manter conectado",Checked=state.Remember,AutoSize=true};login=B("Entrar",true,async(x,y)=>await Login());logRow.Controls.Add(L("E-mail",10,true));logRow.Controls.Add(email);logRow.Controls.Add(L("Senha",10,true));logRow.Controls.Add(pwd);logRow.Controls.Add(login);logRow.Controls.Add(remember);loginPanel.Controls.Add(logRow);root.Controls.Add(loginPanel,0,2);
   monitorPanel=new Panel{Dock=DockStyle.Fill,AutoSize=true,AutoSizeMode=AutoSizeMode.GrowAndShrink};var options=Row();check=B("Verificar agora",true,async(x,y)=>await Poll());options.Controls.Add(check);options.Controls.Add(B("Abrir painel",false,(x,y)=>OpenPanel()));logout=B("Desconectar",false,(x,y)=>Logout());options.Controls.Add(logout);options.Controls.Add(L("Intervalo",10,false));interval=new ComboBox{DropDownStyle=ComboBoxStyle.DropDownList,Width=92};foreach(var n in new[]{30,60,120,300})interval.Items.Add(n+" s");interval.SelectedItem=state.Interval+" s";if(interval.SelectedIndex<0)interval.SelectedIndex=1;interval.SelectedIndexChanged+=(x,y)=>{state.Interval=Int32.Parse(interval.Text.Split(' ')[0]);clock.Interval=state.Interval*1000;Save();};options.Controls.Add(interval);
   var settings=Row(); sound=new CheckBox{Text="Som",Checked=state.Sound,AutoSize=true};sound.CheckedChanged+=(x,y)=>{state.Sound=sound.Checked;Save();};pause=new CheckBox{Text="Silenciar alertas",Checked=state.Paused,AutoSize=true};pause.CheckedChanged+=(x,y)=>{state.Paused=pause.Checked;if(pauseItem!=null)pauseItem.Checked=pause.Checked;Save();};autostart=new CheckBox{Text="Iniciar com o Windows",Checked=Store.Startup(),AutoSize=true};autostart.CheckedChanged+=(x,y)=>{try{Store.Startup(autostart.Checked);}catch{MessageBox.Show("Não foi possível configurar a inicialização automática.");}};settings.Controls.Add(sound);settings.Controls.Add(pause);settings.Controls.Add(autostart);settings.Controls.Add(B("Testar alerta",false,(x,y)=>{if(state.Sound)System.Media.SystemSounds.Asterisk.Play();tray.ShowBalloonTip(6000,"EventFlow","Teste local de notificação — nenhum registro foi alterado.",ToolTipIcon.Info);}));monitorPanel.Controls.Add(settings);monitorPanel.Controls.Add(options);root.Controls.Add(monitorPanel,0,3);
   history=new ListView{Dock=DockStyle.Fill,View=View.Details,FullRowSelect=true,HideSelection=false,ShowItemToolTips=true,BackColor=Color.White,ForeColor=ink,MultiSelect=false};history.Columns.Add("Data",100);history.Columns.Add("Evento",240);history.Columns.Add("Detalhes",340);root.Controls.Add(history,0,4);
   var footer=Row();footer.Controls.Add(L("Histórico local · últimos 120 eventos",9,false));clear=B("Limpar histórico local",false,(x,y)=>{if(busy)return;if(MessageBox.Show("Limpar apenas o histórico deste PC? Nenhum dado do Firebase será alterado.","Histórico",MessageBoxButtons.YesNo)==DialogResult.Yes){state.History.Clear();RenderHistory();Save();}});footer.Controls.Add(clear);footer.Controls.Add(B("Minimizar para bandeja",false,(x,y)=>Hide()));root.Controls.Add(footer,0,5);
   AcceptButton=login;
  }
  void Save(){if(busy)return;try{Store.Save(state);}catch{status.Text="Não foi possível salvar a sessão neste computador.";}}
  void SetConnected(bool value){connected=value;session.Text=value?"Conectado como "+state.Email:"Não conectado";loginPanel.Visible=!value;check.Enabled=value&&!busy;logout.Enabled=value&&!busy;login.Enabled=!busy;email.Enabled=!busy;pwd.Enabled=!busy;remember.Enabled=!busy;clear.Enabled=!busy;}
  void SetBusy(bool value){busy=value;SetConnected(connected);}
  void ResetSession(){api.End();state.Refresh="";state.Uid="";state.Cursors.Clear();state.History.Clear();RenderHistory();SetConnected(false);}
  async Task Login(){if(busy)return;if(email.Text.Trim()==""||pwd.Text==""){status.Text="Informe e-mail e senha.";return;}SetBusy(true);string e=email.Text.Trim(),p=pwd.Text;pwd.Clear();state.Remember=remember.Checked;status.Text="Validando o acesso administrativo…";
   try{ResetSession();await Task.Run(()=>api.Login(e,p));SetConnected(true);status.Text="Conectado. Preparando monitoramento…";}catch(Exception ex){ResetSession();status.Text=ex.Message;}finally{p="";SetBusy(false);Save();}if(connected)await Poll();}
  async Task Poll(){if(busy||String.IsNullOrEmpty(state.Refresh))return;SetBusy(true);try{var events=await Task.Run(()=>MonitorCore.Poll(api,state));SetConnected(true);clock.Interval=state.Interval*1000;foreach(var e in events)state.History.Insert(0,e);if(state.History.Count>120)state.History.RemoveRange(120,state.History.Count-120);RenderHistory();status.Text="Monitorando · última consulta "+DateTime.Now.ToString("HH:mm:ss");if(events.Count>0&&!state.Paused){var last=events[events.Count-1];string title=events.Count==1?last.Title:events.Count+" novos eventos";string detail=events.Count==1?last.Detail:last.Title+" · "+last.Detail+" | Abra para ver todos.";if(state.Sound)System.Media.SystemSounds.Asterisk.Play();tray.ShowBalloonTip(6000,title,detail,ToolTipIcon.Info);}}
   catch(ApiError e){status.Text=e.Message;if(e.Code==401||e.Code==403){ResetSession();ShowWindow();}else if(e.Code==429)clock.Interval=Math.Max(state.Interval,300)*1000;}
   catch(Exception){status.Text="Falha temporária na consulta. Tentaremos novamente.";}
   finally{SetBusy(false);Save();}}
  void Logout(){if(busy)return;ResetSession();email.Text=state.Email??"";pwd.Clear();status.Text="Sessão encerrada. Entre novamente.";Save();}
  void RenderHistory(){history.BeginUpdate();history.Items.Clear();foreach(var e in state.History){var row=new ListViewItem(new[]{Data.LocalTime(e.When),e.Title,e.Detail});row.ToolTipText=e.Detail;history.Items.Add(row);}history.EndUpdate();}
  void ShowWindow(){Show();WindowState=FormWindowState.Normal;Activate();}
  void OpenPanel(){try{Process.Start(new ProcessStartInfo(AppConfig.Panel()){UseShellExecute=true});}catch{MessageBox.Show("Abra o painel pelo endereço "+AppConfig.Panel());}}
 }
 static class SelfTest {
  static void Check(bool ok){if(!ok)throw new Exception("Falha de autoteste.");}
  public static int Run(){
   try{
    const string ts="2026-12-21T20:00:00.123456789Z";
    object presence=Data.Json.DeserializeObject("{\"name\":\"rsvp/x\",\"fields\":{\"nomes\":{\"arrayValue\":{\"values\":[{\"stringValue\":\"Alex\"},{\"stringValue\":\"Jamie\"}]}},\"respostas\":{\"arrayValue\":{\"values\":[{\"stringValue\":\"confirmado\"},{\"stringValue\":\"recusado\"}]}},\"respondidoEm\":{\"timestampValue\":\""+ts+"\"}}}");
    var e=MonitorCore.ConvertEvent("rsvp",presence,"respondidoEm",x=>null);
    Check(e!=null&&e.Detail.Contains("Alex — vai")&&e.Detail.Contains("Jamie — não vai"));
    object gift=Data.Json.DeserializeObject("{\"name\":\"presentes/x\",\"fields\":{\"nomes\":{\"arrayValue\":{\"values\":[{\"stringValue\":\"Alex\"}]}},\"pessoa\":{\"integerValue\":\"0\"},\"presenteId\":{\"integerValue\":\"9\"},\"valorCentavos\":{\"integerValue\":\"100000\"},\"criadoEm\":{\"timestampValue\":\""+ts+"\"},\"informadoEm\":{\"timestampValue\":\""+ts+"\"}}}");
    Check(MonitorCore.ConvertEvent("gift",gift,"criadoEm",x=>null).Detail.Contains("Alex"));
    Check(MonitorCore.ConvertEvent("reported",gift,"informadoEm",x=>null).Title=="Pagamento informado");
    object log=Data.Json.DeserializeObject("{\"name\":\"historicoPresentes/x\",\"fields\":{\"acao\":{\"stringValue\":\"recebido\"},\"giftId\":{\"stringValue\":\"x\"},\"valorNovo\":{\"integerValue\":\"100000\"},\"criadoEm\":{\"timestampValue\":\""+ts+"\"}}}");
    Check(MonitorCore.ConvertEvent("history",log,"criadoEm",x=>gift).Title=="Recebimento confirmado no painel");
    var rows=Data.Arr(Data.Json.DeserializeObject("[{\"readTime\":\""+ts+"\"}]"));
    Check(MonitorCore.Watermark(rows)==ts&&Data.Time(ts)!=DateTimeOffset.MinValue);
    return 0;
   }catch{return 2;}
  }
 }
 static class Program {
  [STAThread] static void Main(string[] args){if(args.Contains("--self-test")){Environment.ExitCode=SelfTest.Run();return;}bool first;using(var m=new Mutex(true,@"Local\EventFlowNotifier",out first)){if(!first){if(!args.Contains("--background"))MessageBox.Show("O notificador já está na bandeja do Windows.");return;}ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);Application.Run(new MainWindow(args.Contains("--background")));}}
 }
}
