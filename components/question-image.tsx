'use client';
import {useState} from 'react';
export function QuestionImage({src}:{src:string}){
 const [failed,setFailed]=useState(false);
 return <div className="question-picture">{failed?<p role="status">Image unavailable. Please check with the host.</p>:<img src={src} alt="Image for this question" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>}</div>;
}
