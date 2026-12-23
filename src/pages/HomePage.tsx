import { ArrowRight, BookOpen, MapPin, School } from 'lucide-react'

export function HomePage() {
  return (
    <>
      <header className="global-header">
        <div className="global-inner">
          <div className="brand">
            <b>飞象内容平台</b>
          </div>
        </div>
      </header>
      <main className="home-page">
        <h1>知识库</h1>
        <a className="home-entry" href="#/textbook-library"><BookOpen size={26}/><div><h2>教材库</h2><p>按学科、教材版本与版次查找教材</p></div><ArrowRight size={20}/></a>
        <a className="home-entry" href="#/textbook-catalogues">
          <BookOpen size={26} />
          <div>
            <h2>教材目录</h2>
            <p>查看和维护小学、初中、高中教材目录</p>
          </div>
          <ArrowRight size={20} />
        </a>
        <a className="home-entry" href="#/homework-config/region/textbook">
          <MapPin size={26} />
          <div>
            <h2>区域配置</h2>
            <p>维护区域使用的教材版本与版次</p>
          </div>
          <ArrowRight size={20} />
        </a>
        <a className="home-entry" href="#/homework-config/school/textbook">
          <School size={26} />
          <div>
            <h2>学校配置</h2>
            <p>查看学校实际使用的教材与配置来源</p>
          </div>
          <ArrowRight size={20} />
        </a>
      </main>
    </>
  )
}
