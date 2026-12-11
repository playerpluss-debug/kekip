// KEKIP running direction samples derived from user-supplied Treadmill Running.fbx.
// Binary FBX 7700; 65 bones; 237 frames at 30 Hz. Cycle frames 111..132,
// endpoints averaged and normalized; source root horizontal travel excluded.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createDirectionRetargeter} from './avatar30-mixamo.mjs?v=7';
export const RUNNING_SOURCE=Object.freeze({sha256:'9c4dd644509c32995535f75c61d38dd827373b80dd72d724d607336ca63d2e93',fps:30,sourceFrames:237,sourceDuration:236/30,startFrame:111,endFrame:132,duration:21/30,bones:65});
const names=['pelvis','spine','chest','neck','head','left_shoulder','left_elbow','left_hand','left_hip','left_knee','left_foot','right_shoulder','right_elbow','right_hand','right_hip','right_knee','right_foot'];
const encoded='AH8AAH3sAH7vAH0UAHkngQAAgQAAgQAAAIEDAIH5ALFjfwAAfwAAfwAAAIEDAIH5ALFj9X0RAn8HC3wX/3Uy/XE6t5kLR+ZmNBhx+Y44FRyG8NGLPpLy2Oh23i5x9Ikq7orWA61g9n0UAn8KCnwZ/XUy/nI3tZr1Oc9nJvt5+KZZEfCD8KWpOI4JzQJ01kRj84Ub643NBq1g/H0YAn4MBnwa+HQy/nI3t5/bJ75lFOJ6/LNlDb6U5ojfMI4bxR5s0E9X9IL97I3NAqVYB3wbAH4O/nwb8XQw/3I4uqfGGrdlBtJ2A7doCpW83YgXKo8nwDdfzFhL9YXj747L/JJADXoi/34Q+X0Y63UsAHI4vLC4FrZlAMtzCa9hCYL05pVAKpEuvElOyGA+9YvQ8JTABYQZBXok/34P+n4S7HcoAHI3u7W0F7ZkAMpzC55QDYgn/KdbLJU0tlBBw2I19ZPB76OrE4Tr93wbAH8H/38L8Hgm/nM3uLS4ILplB810C5lJDo01Aq9iL5c1sk0/vl80+pW868WSEpLC8n0R/38AAn8H9Hgo/nE6ta3EKcJnE9V2DJNBEIos+KdaNpcurj1LulY+ApHD6fGEDa2h9n4Q/n/+AX8F9XgpAHA7tKXSMclnHeJ4DY42E4QW8aZYPpcjrCBat0RPBorS7BmFE9iJ+34T/n///38F93gpAXE7tJ7lN9FoI/N5D4wxF4P47a1eRJYUtABmui1gCYPr8zONG/uE/30V/n8C/X8L+XcsA3A7uZf/PeBrKgl3EYkqGIbk6a9fRJX9yd9txxdvCIMS/TaNHf+EAH0W/X8H/H4T+3UxBXA8wZQXRvhqMiptEYUbGIrX665eQJbj48Ns3v96BI45BhyEJuSK+n0X/H8K/n0Z/3Q0BG8+yJcrThZiM0lbD4IDGIzS7adYO53M+rJk+eZ8AJ5RCeyDLbWk7XsX/H4MBXwbBnM1Am5Azpw8UjJTMF5HDoTqFo3P9pZFNqe4CqpdENh3+qlcC7qXKY/X4nkZ/X4PCnwcC3M1AW1C1KRLUUpBK24wDojYFJDH+4YkM7SoEqhaG9N08qxeC5PAGYQP5Xge/X4QCnwbC3M0AW1B2KpVT1YxKHUeDo7KFJm484L7Mr6gFKRWHs5x76VXA4L0B5E+9Hsd/n4MBn0VB3UxAW1B165YUlYtKnQeD5PAGK+h7YzPNMCfEaNVG8tw8phH94Yi+adaAH0W/38GA34NA3Yu/21B0qtSVU41Lm0uC5HDH9iM8aOrOr+kCKhbEdN18pM/84ot96xfAX4TAH8DA34LAXYu/m1CyKNBWDdJNV5DCYvQHwCF88WQQbWx+69iBOJ784428oYg/qhb/X4SAX8CBn4LAXct/W5Av54wVxlZO0pVBIPoHCKJ7+eFRqjE77tp+Pp/84428YL+Aqpd934RAX8ECX4RAHYv/G8+upodUfxiOzNk/YILGi+N7e+ERJvc5NBy7Bd79Iwz8YXjAate9X0RAn8HC3wX/3Uy/XE6t5kLR+ZmNBhx+Y44FRyG8NGLPpLy2Oh23i5x9Ikq7orWA61g';
const toes=[[56.29,0.03],[44.06,0],[30.73,0.15],[20.62,1.24],[14.84,5.73],[13.66,16],[12.48,30.31],[6.93,46.26],[2.23,60.97],[0.76,69.42],[0.19,69.11],[0.01,60.9],[0.07,46.24],[0.57,30.57],[2.44,18.86],[8.8,12.5],[20.65,10.77],[35.4,7.91],[50.22,3.48],[60.74,0.83],[63.31,0.17],[56.29,0.03]];
const hips=[0.16,0.12,2.37,4.7,6.69,7.92,7.11,6.03,4.93,3.18,1.92,1.75,3.21,5.2,6.32,7.43,7.83,5.85,4.93,3.09,1.13,0.16];
export function createRunningSource(){
 const data=Int8Array.from(atob(encoded),c=>c.charCodeAt(0));
 if(data.length!==23*17*3)throw Error('Invalid running data length');
 const vector=(f,i)=>new T.Vector3().fromArray(data,(f*17+i)*3).normalize();
 const restDirections=new Map(names.map((n,i)=>[n,vector(0,i)]));
 const indices=t=>{const f=((t*30%21)+21)%21,i=Math.floor(f);return [i,i+1,f-i];};
 function footHeights(t){const [a,b,u]=indices(t);return toes[a].map((v,i)=>T.MathUtils.lerp(v,toes[b][i],u));}
 return {duration:RUNNING_SOURCE.duration,bones:65,tracks:159,missing:[],restDirections,soleContact:false,slipCorrection:false,
  frame(t){const [a,b,u]=indices(t);return new Map(names.map((n,i)=>[n,vector(a+1,i).lerp(vector(b+1,i),u).normalize()]));},
  flightLift(t){return Math.max(0,Math.min(...footHeights(t))-.5)/104.2749;},
  hipRise(t){const [a,b,u]=indices(t);return T.MathUtils.lerp(hips[a],hips[b],u)/104.2749;},
  contactWeights(t){const h=footHeights(t),low=Math.min(...h);return h.map(v=>Math.exp(-(v-low)/2));},
  dispose(){}
 };
}
export function createEmbeddedRunning(rigs){return createDirectionRetargeter(rigs,createRunningSource());}
