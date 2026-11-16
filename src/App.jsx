import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import { ContentProvider } from './data/content.jsx'

// The editors are only downloaded when someone opens them
const AdminApp = lazy(() => import('./admin/AdminApp.jsx')) // simple editor for Chris
const StudioRoute = lazy(() => import('./studio/StudioRoute.jsx')) // full Sanity Studio (advanced)
const CardPage = lazy(() => import('./pages/Card.jsx')) // digital business card (/card)
// Each page's code loads only when it's visited (Home ships with the main bundle)
const Work = lazy(() => import('./pages/Work.jsx'))
const Project = lazy(() => import('./pages/Project.jsx'))
const About = lazy(() => import('./pages/About.jsx'))
const Contact = lazy(() => import('./pages/Contact.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

// Keep the old Squarespace URLs working
const legacy = {
  '/graphicsbranding': '/work/graphics',
  '/new-gallery': '/work/sketchbook',
  '/vinyl-bike-projects': '/work/vinyl-bike',
  '/new-gallery-2': '/work/wheelhouse',
  '/soundthrone': '/work/sound-throne',
  '/contact-skye': '/contact',
}

function PublicSite() {
  return (
    <ContentProvider>
      <div className="site">
        <a href="#main" className="skip-link">Skip to content</a>
        <ScrollToTop />
        <Header />
        <main id="main">
          <Suspense fallback={<div className="page-loading" />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/work" element={<Work />} />
              <Route path="/work/:slug" element={<Project />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              {Object.entries(legacy).map(([from, to]) => (
                <Route key={from} path={from} element={<Navigate to={to} replace />} />
              ))}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </ContentProvider>
  )
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<div className="boot boot--admin">Loading editor…</div>}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route
        path="/studio/*"
        element={
          <Suspense fallback={<div className="boot boot--admin">Loading studio…</div>}>
            <StudioRoute />
          </Suspense>
        }
      />
      <Route
        path="/card"
        element={
          <ContentProvider>
            <Suspense fallback={<div className="boot" />}>
              <CardPage />
            </Suspense>
          </ContentProvider>
        }
      />
      <Route path="*" element={<PublicSite />} />
    </Routes>
  )
}
