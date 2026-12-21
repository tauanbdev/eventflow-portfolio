import {config} from './runtime-config.mjs';
import {demoRepository} from './demo-repository.mjs';
export async function repository(){
 if(config.mode==='demo')return demoRepository();
 if(config.mode==='firebase'){const {firebaseRepository}=await import('./firebase-repository.mjs');return firebaseRepository(config.firebase);}
 throw Error('Unknown environment.');
}
