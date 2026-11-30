import 'react-toastify/dist/ReactToastify.css'

import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { SplashScreen } from '@capacitor/splash-screen'
import isPropValid from '@emotion/is-prop-valid'
import { useEffect } from 'react'
import { Helmet } from 'react-helmet'
import { useTranslation } from 'react-i18next'
import { Provider } from 'react-redux'
import { Route, Switch, useHistory } from 'react-router-dom'
import { StyleSheetManager, ThemeProvider } from 'styled-components'

import { store } from '../../redux/store'
import { ConnectedBreakpoint, useIsDesktop } from '../../utils/useBreakpoint'
import { useGoogleAnalytics } from '../../utils/useGoogleAnalytics'
import DesktopLayout from '../desktop/DesktopLayout'
import SomethingWentWrongBoundary from '../error/SomethingWentWrongBoundary'
import MobileLayout from '../mobile/MobileLayout'
import GlobalStyle, { theme } from '../ui/GlobalStyle'
import Toast from '../ui/Toast'
import Auth from './Auth'
import redirectRoutes from './redirectRoutes'

const Layout = () => {
  const isDesktop = useIsDesktop()
  const layout = isDesktop ? <DesktopLayout /> : <MobileLayout />

  return layout
}

const shouldForwardProp = (propName, target) =>
  typeof target === 'string' ? isPropValid(propName) : true

const AppContent = () => {
  const isDesktop = useIsDesktop()
  const { i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'

  return (
    <StyleSheetManager
      shouldForwardProp={shouldForwardProp}
      enableVendorPrefixes
    >
      <Helmet defaultTitle="Falling Fruit" titleTemplate="%s | Falling Fruit" />
      <Auth />
      <Toast
        position={
          isDesktop ? (isRTL ? 'bottom-left' : 'bottom-right') : 'top-center'
        }
        autoClose={3000}
        closeOnClick
        rtl={isRTL}
      />
      <ThemeProvider theme={theme}>
        <SomethingWentWrongBoundary>
          <Switch>
            {redirectRoutes}
            <Route>
              <Layout />
            </Route>
          </Switch>
        </SomethingWentWrongBoundary>
        <GlobalStyle />
        <ConnectedBreakpoint />
      </ThemeProvider>
    </StyleSheetManager>
  )
}

const AppWithRouter = () => {
  const history = useHistory()

  useEffect(() => {
    SplashScreen.hide()

    if (Capacitor.getPlatform() === 'ios') {
      document.documentElement.classList.add('platform-ios')
    }

    const handleAppUrlOpen = CapacitorApp.addListener('appUrlOpen', (data) => {
      try {
        const url = new URL(data.url)
        const path = url.pathname + url.search + url.hash
        history.push(path)
      } catch (error) {
        console.error('Error parsing app URL:', error)
      }
    })

    return () => {
      handleAppUrlOpen.remove()
    }
  }, []) //eslint-disable-line

  return <AppContent />
}

const App = () => {
  useGoogleAnalytics()

  return (
    <Provider store={store}>
      <AppWithRouter />
    </Provider>
  )
}
export default App
