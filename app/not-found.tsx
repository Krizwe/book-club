import Link from "next/link";
export default function NotFound() { return <div className="page empty-state"><span>📚</span><h1>Такой страницы нет</h1><p>Возможно, книга вернулась не на ту полку.</p><Link className="button" href="/">На главную</Link></div>; }
