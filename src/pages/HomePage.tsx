import { ArrowRight, BookOpen } from 'lucide-react'

export function HomePage(){
  return <><header className="global-header"><div className="global-inner"><div className="brand"><b>飞象内容平台</b></div></div></header>
    <main className="home-page"><h1>知识库</h1><a className="home-entry" href="#/textbook-catalogues"><BookOpen size={26}/><div><h2>教材目录</h2><p>查看和维护小学、初中、高中教材目录</p></div><ArrowRight size={20}/></a></main>
  </>
}
