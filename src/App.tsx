import { useEffect, useState } from 'react'
import { HomePage } from './pages/HomePage'
import { CatalogPage } from './pages/CatalogPage'

export function App(){
  const [route,setRoute]=useState(window.location.hash)
  useEffect(()=>{
    const update=()=>setRoute(window.location.hash)
    window.addEventListener('hashchange',update)
    return ()=>window.removeEventListener('hashchange',update)
  },[])
  return route.startsWith('#/textbook-catalogues')?<CatalogPage/>:<HomePage/>
}
