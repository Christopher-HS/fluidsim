import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import mouse1icon from "./assets/icons/mouse1.svg";
import mouse2icon from "./assets/icons/mouse2.svg";
import touchscreen from "./assets/icons/touchscreen.svg";
import Sketch from "./components/Sketch/P5Sketch";
import ControlPanel from "./components/ControlPanel/ControlPanel";
import Alert from "@mui/material/Alert";
import "./App.css";

export default function App() {
  const [data, setData] = useState({ gridSize: 30 });
  const [isSketchMounted, setIsSketchMounted] = useState(false);
  useEffect(() => {
    isSketchMounted && console.log("Sketch mounted");
  }, [isSketchMounted]);

  return (
    <>
      <h1 className="font-bold text-center text-shadow-lg text-6xl text-[#080f59]">
        Semi-Lagrangian Fluid Simulation
      </h1>
      <br />
      <br />
      <div className={`flex flex-wrap gap-10 w-[95vw] m-3`}>
        <div className="flex order-1 md:order-3 flex-1 flex-col">
          {(window.innerWidth > 764 && (
            <div>
              <Alert
                id="mouse1alert"
                severity="info"
                icon={<img width={"35"} src={mouse1icon} />}
                onClose={() => {
                  document.getElementById("mouse1alert").hidden = true;
                }}
              >
                Left-click applies a force to the fluid in the direction of the
                cursor's movement
              </Alert>

              <Alert
                id="mouse2alert"
                severity="info"
                icon={<img width={"25"} src={mouse2icon} />}
                onClose={() => {
                  document.getElementById("mouse2alert").hidden = true;
                }}
              >
                Right-click adds smoke particles and heat
              </Alert>
            </div>
          )) || (
            <Alert
              id="singleinputalert"
              severity="info"
              icon={<img width={"25"} src={touchscreen}></img>}
              onClose={() => {
                document.getElementById("singleinputalert").hidden = true;
              }}
            >
              Interact with the fluid using{" "}
              <b
                onClick={() => {
                  document
                    .getElementById("inputmodebutton")
                    .scrollIntoView({ behavior: "smooth", block: "center" });
                }}
              >
                <u>Single-Input Mode</u>
              </b>
            </Alert>
          )}

          <Alert
            id="frameratealert"
            severity="warning"
            //icon={<img width={"30"} src={mouse2icon}></img>}
            onClose={() => {
              document.getElementById("frameratealert").hidden = true;
            }}
          >
            Lower the <b>resolution</b> or <b>maximum PCG iterations</b> if
            frame-rate is too low
          </Alert>
        </div>
        <div className="order-2 md:order-1">
          <ControlPanel setData={setData} />
        </div>
        <div className="order-2">
          <Sketch className="order-2" data={data} />
        </div>
      </div>
    </>
  );
}
