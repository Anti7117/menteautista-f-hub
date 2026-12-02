import { BrowserRouter, Route, Routes } from "react-router-dom"
import Bio from "./Bio"
import Roulette from "./Roulette"


const Routing = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="" element={<Roulette />} />
        <Route path="/rulett" element={<Roulette />} />
        <Route path="/bio" element={<Bio />} />
      </Routes>
    </BrowserRouter>
  )
}

export default Routing
