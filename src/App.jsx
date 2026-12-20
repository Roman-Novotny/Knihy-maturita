import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Knihy from './pages/Knihy.jsx'
import BookDetail from './pages/BookDetail.jsx'
import Autori from './pages/Autori.jsx'
import AuthorDetail from './pages/AuthorDetail.jsx'
import Seznamy from './pages/Seznamy.jsx'
import ListDetail from './pages/ListDetail.jsx'
import OProjektu from './pages/OProjektu.jsx'
import Reader from './pages/Reader.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="knihy" element={<Knihy />} />
        <Route path="knihy/:slug" element={<BookDetail />} />
        <Route path="knihy/:slug/cist" element={<Reader />} />
        <Route path="autori" element={<Autori />} />
        <Route path="autori/:slug" element={<AuthorDetail />} />
        <Route path="seznamy" element={<Seznamy />} />
        <Route path="seznamy/:id" element={<ListDetail />} />
        <Route path="o-projektu" element={<OProjektu />} />
      </Route>
    </Routes>
  )
}
