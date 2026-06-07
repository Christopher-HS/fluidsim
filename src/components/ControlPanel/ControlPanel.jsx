import "./ControlPanel.css";
import data from "../../engine/config.json";
import controller from "../../engine/Controller";
import Dropdown from "../Dropdown/Dropdown";
import mouse from "../../assets/icons/mouse.svg";
import touchscreen from "../../assets/icons/touchscreen.svg";
import trackpad from "../../assets/icons/trackpad.svg";
import { useEffect, useRef, useState } from "react";
import Tooltip from "@mui/material/Tooltip";
import Slider from "@mui/material/Slider";
import Input from "@mui/material/Input";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { isNumericalString } from "motion";
export default function ControlPanel({ setData }) {
  const [simulationRunning, setSimulationRunning] = useState(true);
  const [gridSize, setGridSize] = useState(controller.getGridSize());
  const [gridSizeValue, setGridSizeValue] = useState(controller.getGridSize());
  const [showSoot, setShowSoot] = useState(true);
  const [showStats, setShowStats] = useState(false);
  const [sootColour, setSootColour] = useState("#FFFFFF");
  const [showVelocityVectors, setShowVelocityVectors] = useState(false);
  const [showPressure, setShowPressure] = useState(false);
  const [showTemperature, setShowTemperature] = useState(false);
  const [PCGIterations, setPCGIterations] = useState(() => {
    return controller.getPCGIterations();
  });
  const [randomizeVelocity, setRandomizeVelocity] = useState(true);
  const [gravity, setGravity] = useState(true);
  const [sootDensity, setSootDensity] = useState(1.5);
  const [addSootRate, setAddSootRate] = useState(controller.getAddSootRate());
  const [targetTemperature, setTargetTemperature] = useState(() => {
    return controller.getTargetTemperature() - 273;
  });
  const [singleInputMode, setSingleInputMode] = useState(
    window.screen.width < 768,
  );
  const [singleInputSelection, setSingleInputSelection] = useState("addsoot");

  useEffect(() => {
    setData({
      running: simulationRunning,
      gridSize: gridSize,
      showSoot: showSoot,
      showStats: showStats,
      sootColour: sootColour,
      showVelocityVectors: showVelocityVectors,
      showPressure: showPressure,
      showTemperature: showTemperature,
      gravity: gravity,
      singleInputMode: singleInputMode,
      singleInputSelection: singleInputSelection,
    });
  }, [
    simulationRunning,
    gridSize,
    showSoot,
    showStats,
    sootColour,
    showVelocityVectors,
    showPressure,
    showTemperature,
    gravity,
    singleInputMode,
    singleInputSelection,
  ]);

  return (
    <div className="content relative bottom-10 flex flex-col items-start border-solid rounded-md border-2 min-w-80 p-2 self-start">
      <div className="relative top-0 left-0 bg-white rounded-sm w-full text-center">
        Control Panel
      </div>

      {(!simulationRunning && (
        <button
          className="hover:text-[#33cc33]"
          onClick={() => {
            setSimulationRunning(true);
            controller.startSimulation();
          }}
        >
          Start simulation
        </button>
      )) || (
        <button
          className="hover:text-[#ff3300]"
          onClick={() => {
            setSimulationRunning(false);
            controller.stopSimulation();
          }}
        >
          Stop simulation
        </button>
      )}
      <button
        className="hover:text-[#666699]"
        onClick={() => {
          setSimulationRunning(false);
          controller.resetSimulation();
        }}
      >
        Clear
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
                  onMouseUp={() => {
                    setGridSize(
                      document.getElementById("gridsizeslider").value,
                    );
                  }}
                  onTouchEnd={() => {
                    setGridSize(
                      document.getElementById("gridsizeslider").value,
                    );
                  }}
                  onInput={() => {
                    setGridSizeValue(
                      document.getElementById("gridsizeslider").value,
                    );
                  }}
                  min={8}
                  max={256}
                  type="range"
                  defaultValue={gridSize}
                  disabled={simulationRunning}
                ></input>
              ),
              value: gridSizeValue,
              tooltip:
                (simulationRunning && "Stop simulation to adjust resolution") ||
                "Adjust the dimensions of the NxN grid",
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
              tooltip: "Enabling may impact performance at higher resolutions",
            },
            {
              title: "Show pressure",
              input: (
                <input
                  id="showpressurecheckbox"
                  onChange={(e) => {
                    setShowPressure(e.target.checked);
                  }}
                  type="checkbox"
                  checked={showPressure}
                ></input>
              ),
              value: "",
            },
            {
              title: "Show temperature",
              input: (
                <input
                  id="showtemperaturecheckbox"
                  onChange={(e, value) => {
                    setShowTemperature(e.target.checked);
                  }}
                  type="checkbox"
                  checked={showTemperature}
                ></input>
              ),
              value: "",
              tooltip: "",
            },
            {
              title: "Show smoke",
              input: (
                <div>
                  <input
                    id="showsootcheckbox"
                    onChange={(e) => {
                      setShowSoot(e.target.checked);
                    }}
                    type="checkbox"
                    checked={showSoot}
                  ></input>
                  {/*                   <input
                    className="pl-3"
                    id="sootcolour"
                    type="color"
                    onChange={() => {
                      setSootColour(
                        document.getElementById("sootcolour").value,
                      );
                    }}
                    defaultValue={sootColour}
                  /> */}
                </div>
              ),
              value: "",
            },
            {
              title: "Performace stats",
              input: (
                <div>
                  <input
                    id="showstatscheckbox"
                    onChange={(e) => {
                      setShowStats(e.target.checked);
                    }}
                    type="checkbox"
                    checked={showStats}
                  ></input>
                </div>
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
              title: "Max iterations",
              input: (
                <Slider
                  id="pcgiterationsslider"
                  onChange={(e) => {
                    setPCGIterations(String(e.target.value));
                  }}
                  onChangeCommitted={() => {
                    controller.setPCGIterations(PCGIterations);
                  }}
                  size="small"
                  step={2}
                  min={2}
                  max={30}
                  value={Number(PCGIterations) || 0}
                />
              ),
              value: (
                <Input
                  value={PCGIterations}
                  size="small"
                  onChange={(e) => {
                    if (/^\d*\.?\d*$/.test(e.target.value)) {
                      setPCGIterations(e.target.value);
                    }
                  }}
                  onBlur={(e) => {
                    let n = Number(PCGIterations);
                    if (isNaN(n)) n = 0;
                    n = Math.max(0, Math.min(30, n));
                    setPCGIterations(String(n));
                    controller.setPCGIterations(PCGIterations);
                  }}
                />
              ),
              tooltip:
                "Lower values offer better performance at the cost of physical accuracy",
            },
            {
              title: "Randomize velocity",
              input: (
                <input
                  id="randomizevelocitycheckbox"
                  onChange={() => {
                    setRandomizeVelocity(
                      document.getElementById("randomizevelocitycheckbox")
                        .checked,
                    );
                    controller.setRandomizeVelocity(
                      document.getElementById("randomizevelocitycheckbox")
                        .checked,
                    );
                  }}
                  type="checkbox"
                  checked={randomizeVelocity}
                ></input>
              ),
              value: "",
              tooltip: "Start the simulation with some energy",
            },
            {
              title: "Buoyancy",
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
              tooltip: "Enable the effects of gravity",
            },
            {
              title: "Smoke density",
              input: (
                <Slider
                  id="sootdensityslider"
                  onChange={(e) => {
                    setSootDensity(String(e.target.value));
                  }}
                  onChangeCommitted={() => {
                    controller.setSootDensity(sootDensity);
                  }}
                  size="small"
                  step={0.1}
                  min={0.1}
                  max={5.9}
                  value={Number(sootDensity) || 0}
                />
              ),
              value: (
                <Input
                  value={sootDensity}
                  size="small"
                  onChange={(e) => {
                    if (/^\d*\.?\d*$/.test(e.target.value)) {
                      setSootDensity(e.target.value);
                    }
                  }}
                  onBlur={(e) => {
                    let n = Number(sootDensity);
                    if (isNaN(n)) n = 0;
                    n = Math.max(0, Math.min(5.9, n));
                    setSootDensity(String(n));
                    controller.setSootDensity(sootDensity);
                  }}
                />
              ),
              tooltip: "Relative to air(density 1), denser smoke tends to fall",
            },
            {
              title: "Add smoke rate",
              input: (
                <Slider
                  id="addsootrateslider"
                  onChange={(e) => {
                    setAddSootRate(String(e.target.value));
                  }}
                  onChangeCommitted={() => {
                    controller.setAddSootRate(addSootRate);
                  }}
                  size="small"
                  step={0.1}
                  min={0.5}
                  max={20}
                  value={Number(addSootRate) || 0}
                />
              ),
              value: (
                <Input
                  value={addSootRate}
                  size="small"
                  onChange={(e) => {
                    if (/^\d*\.?\d*$/.test(e.target.value)) {
                      setAddSootRate(e.target.value);
                    }
                  }}
                  onBlur={(e) => {
                    let n = Number(addSootRate);
                    if (isNaN(n)) n = 0;
                    n = Math.max(0, Math.min(20, n));
                    setAddSootRate(String(n));
                    controller.setAddSootRate(addSootRate);
                  }}
                />
              ),
            },
            {
              title: "Target temp °C",
              input: (
                <Slider
                  value={Number(targetTemperature) || 0}
                  id="targettemperatureslider"
                  onChange={(e) => {
                    setTargetTemperature(String(e.target.value));
                  }}
                  onChangeCommitted={() => {
                    controller.setTargetTemperature(targetTemperature);
                  }}
                  size="small"
                  step={50}
                  min={0}
                  max={1000}
                />
              ),
              value: (
                <div className="flex items-center">
                  <Input
                    value={targetTemperature}
                    size="small"
                    onChange={(e) => {
                      if (/^\d*\.?\d*$/.test(e.target.value)) {
                        setTargetTemperature(e.target.value);
                      }
                    }}
                    onBlur={(e) => {
                      let n = Number(targetTemperature);
                      if (isNaN(n)) n = 0;
                      n = Math.max(0, Math.min(1000, n));
                      setTargetTemperature(String(n));
                      controller.setTargetTemperature(targetTemperature);
                    }}
                  />
                </div>
              ),
              tooltip:
                "Relative to ambient temperature (0°C), hotter smoke tends to rise",
            },
          ],
        }}
      />

      <ToggleButton
        id="inputmodebutton"
        className="w-full"
        selected={singleInputMode}
        onClick={() => {
          setSingleInputMode(!singleInputMode);
        }}
      >
        {(!singleInputMode && (
          <Tooltip
            arrow
            placement="top-start"
            title={
              "Multi-Input Mode: Suggested for users with a mouse or trackpad"
            }
          >
            <div className="flex items-center">
              <img className="relative bottom-1" width={30} src={mouse}></img>
              <p className="text-xl">/</p>
              <img className="relative left-1" width={25} src={trackpad}></img>

              <p className="ml-4"> Multi-input mode</p>
            </div>
          </Tooltip>
        )) || (
          <Tooltip
            arrow
            placement="top-start"
            title={
              "Single-Input Mode: Select an option below and use the primary input to perform said action"
            }
          >
            <div className="flex items-center">
              <img className="relative " width={30} src={touchscreen}></img>

              <p className="ml-2"> Single-input mode</p>
            </div>
          </Tooltip>
        )}
      </ToggleButton>

      {singleInputMode && (
        <div className="w-full">
          <ToggleButtonGroup
            className="w-full"
            value={singleInputSelection}
            exclusive
            onChange={(e, newSelection) => {
              if (newSelection !== null) {
                setSingleInputSelection(newSelection);
                console.log(newSelection);
              }
            }}
          >
            <ToggleButton className="w-full" value={"applyforce"}>
              Apply Force
            </ToggleButton>
            <ToggleButton className="w-full" value={"addsoot"}>
              Add soot
            </ToggleButton>
          </ToggleButtonGroup>
        </div>
      )}
    </div>
  );
}
