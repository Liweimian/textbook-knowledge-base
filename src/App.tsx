import {TextbookLibraryPage} from './pages/TextbookLibraryPage'
import { useEffect, useState } from 'react'
import { CatalogPage } from './pages/CatalogPage'
import { HomePage } from './pages/HomePage'
import { TextbookConfigPage } from './pages/TextbookConfigPage'

export function App() {
  const [route, setRoute] = useState(window.location.hash)
  useEffect(() => {
    const update = () => setRoute(window.location.hash)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  if (route.startsWith('#/textbook-library')) return <TextbookLibraryPage/>
  if (route.startsWith('#/homework-config/region/textbook'))
    return <TextbookConfigPage key="region" scope="region" />
  if (route.startsWith('#/homework-config/school/textbook'))
    return <TextbookConfigPage key="school" scope="school" />
  return route.startsWith('#/textbook-catalogues') ? (
    <CatalogPage />
  ) : (
    <HomePage />
  )
}
