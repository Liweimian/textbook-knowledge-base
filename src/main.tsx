import { createRoot } from 'react-dom/client'
import { MetisConfigProvider } from '@yuanfudao/metis-web-component/dist/MetisConfigProvider'
import { zhCN } from '@yuanfudao/metis-web-component/dist/locale'
import '@yuanfudao/metis-web-component/dist/theme/default.less'
import { App } from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <MetisConfigProvider locale={zhCN} theme="blue" originTheme={{token:{colorPrimary:'#355fdf',borderRadius:6,fontFamily:'-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif'}}}>
    <App/>
  </MetisConfigProvider>
)
