"use client";
export default function ErrorPage({reset}:{error:Error&{digest?:string};reset:()=>void}){return <div className="page empty-state"><span>🫖</span><h1>Что-то пошло не так</h1><p>Не удалось достать книги с полки. Попробуйте ещё раз.</p><button className="button" onClick={reset}>Повторить</button></div>}
