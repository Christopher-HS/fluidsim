import "./ControlPanel.css";
import data from "../../../config.json";
import controller from "../../../Controller";
import Dropdown from "../Dropdown/Dropdown";
import { useEffect, useRef, useState } from "react";
export default function ControlPanel({ setData }) {
  const [simulationRunning, setSimulationRunning] = useState(false);
  const [gridSize, setGridSize] = useState(data.Display.gridSize);
  const [cellSize, setCellSize] = useState(data.Display.cellSize);
  const [showSoot, setShowSoot] = useState(true);
  const [showVelocityVectors, setShowVelocityVectors] = useState(false);
  const [showPressure, setShowPressure] = useState(false);
  const [gravity, setGravity] = useState(true);
  const [sootDensity, setSootDensity] = useState(3);

  useEffect(() => {
    console.log("hello");
    setData({
      running: simulationRunning,
      gridSize: gridSize,
      cellSize: cellSize,
      showSoot: showSoot,
      showVelocityVectors: showVelocityVectors,
      showPressure: showPressure,
      gravity: gravity,
      sootDensity: sootDensity,
    });
  }, [
    simulationRunning,
    gridSize,
    cellSize,
    showSoot,
    showVelocityVectors,
    showPressure,
    gravity,
    sootDensity,
  ]);

  return (
    <div className="content relative flex flex-col items-start border-solid rounded-md border-2 min-w-80 p-2 self-start">
      <div className="relative top-0 left-0 bg-white rounded-sm w-full text-center">
        Control Panel
      </div>
      <button
        className="hover:text-[#33cc33]"
        onClick={() => {
          setSimulationRunning(true);
          controller.startSimulation();
        }}
      >
        Start
      </button>
      <button
        className="hover:text-[#ff3300]"
        onClick={() => {
          setSimulationRunning(false);
          controller.stopSimulation();
        }}
      >
        Stop
      </button>
      <button
        className="hover:text-[#666699]"
        onClick={() => {
          controller.resetSimulation();
        }}
      >
        Reset
      </button>
      <Dropdown
        dropdown={{
          name: "Display",
          items: [
            {
              title: "Resolution",
              input: (
                <input
                  id="gridsizeslider"
                  onChange={() => {
                    setGridSize(
                      document.getElementById("gridsizeslider").value,
                    );
                  }}
                  min={5}
                  max={128}
                  value={gridSize}
                  type="range"
                  disabled={simulationRunning}
                ></input>
              ),
              value: gridSize,
            },
            {
              title: "Voxel(cell) size",
              input: (
                <input
                  id="voxelsizeslider"
                  onChange={() => {
                    setCellSize(
                      document.getElementById("voxelsizeslider").value,
                    );
                  }}
                  min={1}
                  max={50}
                  value={cellSize}
                  type="range"
                ></input>
              ),
              value: cellSize,
            },
            {
              title: "Show velocity field",
              input: (
                <input
                  id="showvelocityvectorscheckbox"
                  onChange={() => {
                    setShowVelocityVectors(
                      document.getElementById("showvelocityvectorscheckbox")
                        .checked,
                    );
                  }}
                  type="checkbox"
                  checked={showVelocityVectors}
                ></input>
              ),
              value: "",
            },
            {
              title: "Show pressure",
              input: (
                <input
                  id="showpressurecheckbox"
                  onChange={() => {
                    setShowPressure(
                      document.getElementById("showpressurecheckbox").checked,
                    );
                  }}
                  type="checkbox"
                  checked={showPressure}
                ></input>
              ),
              value: "",
            },
            {
              title: "Show soot(smoke)",
              input: (
                <input
                  id="showsootcheckbox"
                  onChange={() => {
                    setShowSoot(
                      document.getElementById("showsootcheckbox").checked,
                    );
                  }}
                  type="checkbox"
                  checked={showSoot}
                ></input>
              ),
              value: "",
            },
          ],
        }}
      />
      <Dropdown
        dropdown={{
          name: "Simulation",
          items: [
            {
              title: "Gravity",
              input: (
                <input
                  id="gravitycheckbox"
                  onChange={() => {
                    setGravity(
                      document.getElementById("gravitycheckbox").checked,
                    );
                  }}
                  type="checkbox"
                  checked={gravity}
                ></input>
              ),
              value: "",
            },
            {
              title: "Soot density",
              input: (
                <input
                  id="sootdensityslider"
                  onChange={() => {
                    setSootDensity(
                      document.getElementById("sootdensityslider").value,
                    );
                  }}
                  step={0.1}
                  min={0.1}
                  max={10}
                  value={sootDensity}
                  type="range"
                ></input>
              ),
              value: sootDensity,
            },
          ],
        }}
      />
    </div>
  );
}
