import { useEffect, useRef, useState } from "react";
import reactLogo from "./assets/react.svg";
import viteLogo from "./assets/vite.svg";
import heroImg from "./assets/hero.png";
import Sketch from "./components/Sketch/Sketch";
import ControlPanel from "./components/ControlPanel/ControlPanel";
import "./App.css";

export default function App() {
  const [data, setData] = useState({ gridSize: 30 });
  useEffect(() => {
    console.log("re rendered");
  }, []);

  return (
    <>
      <button onClick={() => {}}>Hello</button>
      <br />
      <br />
      <div className="flex gap-10 items-start">
        <ControlPanel setData={setData} />
        <Sketch data={data} />
      </div>
    </>
  );
}
