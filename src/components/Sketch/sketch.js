import FluidGrid from "../../engine/FluidGrid.js";
import controller from "../../engine/Controller.js";
import data from "../../engine/config.json" with {type:"json"}


export default function sketch (p) {

  let prevMouse = [];
  const flags = {
    displayingVelocity: true,
  };
  const drawingFlags = {
    pressure: false,
    velocity: false,
    smoke: true,
    temp: false,
  };
  
  let gridX = data.Display.gridX;
  let gridY = data.Display.gridY;
  let gridSize = controller.getGridSize(); //cells
  let cellSize = data.Display.cellSize;

  let drawBuffer = p.createGraphics(30, 30)
  let vectorBuffer

  let smokeColour = {r:255,g:255,b:255}
  let backgroundColour = 0

  let grid
  let singleInputMode
  let singleInputSelection
  let simulationRunning

  let showingStats = false

  let framerate = 0
  let velocityAdvectionTime = 0
  let sootAdvectionTime = 0
  let pressureSolveTime = 0
  let pressureUpdateTime = 0

  p.setup = function () {
    p.createCanvas(
      gridSize * cellSize + 2 * gridX,
      gridSize * cellSize + 2 * gridY,
    );
    p.drawingContext.willReadFrequently = true
    drawBuffer.pixelDensity(1);
    vectorBuffer = p.createGraphics(gridSize*cellSize, gridSize*cellSize)
    p.frameRate(60);
    //p.noSmooth();
    p.pixelDensity(1);
    grid = controller.getGrid()
    p.textSize(10);
    p.textAlign(p.CENTER, p.CENTER);
    const velocity = {
      horizontal: 0,
      vertical: 0,
    };

    prevMouse = [p.mouseX, p.mouseY];
    simulationRunning && grid.start()
  };

  p.updateWithProps = props =>{
    if(props.data){
      simulationRunning = props.data.running
      singleInputMode = props.data.singleInputMode
      singleInputSelection = props.data.singleInputSelection
      showingStats = props.data.showStats

      flags.displayingVelocity = props.data.showVelocityVectors
      drawingFlags.pressure = props.data.showPressure
      drawingFlags.temp = props.data.showTemperature
      drawingFlags.smoke = props.data.showSoot
      controller.setGravityEnabled(props.data.gravity)
      if(p.width != parseInt(props.data.gridSize)*cellSize){
        gridSize = parseInt(props.data.gridSize)

        cellSize = parseInt(props.width)*0.7/gridSize
        p.resizeCanvas(gridSize*cellSize+2*gridX, gridSize*cellSize+2*gridY, false)

        drawBuffer.remove()
        drawBuffer = p.createGraphics(gridSize, gridSize)
        controller.setGridSize(gridSize)

      }
    }

  }


  p.draw = function () {

    let start = Date.now();
    p.background(backgroundColour)
    if (p.mouseIsPressed && isOnGrid(p.mouseX, p.mouseY)) {
      if (p.mouseButton.left) {

        if(singleInputMode){
          switch (singleInputSelection) {
            case "applyforce":
              changeVelocity(prevMouse[0], prevMouse[1])
              break;
            case "addsoot":
              addSoot()
              break
            default:
              break;
          }
        }
        else{
          changeVelocity(prevMouse[0], prevMouse[1]);

        }
      }
      if (p.mouseButton.right && isOnGrid(p.mouseX, p.mouseY)) {

        addSoot()
      }

    }
    prevMouse = [p.mouseX, p.mouseY];

    switch (true) {
      case drawingFlags.pressure:
        drawPressureToBuffer(grid.pressureArray, drawBuffer);
        p.image(
          drawBuffer,
          gridX,
          gridY,
          gridSize * cellSize,
          gridSize * cellSize,
        );
        break;
      case drawingFlags.velocity:
        drawBuffer.pixelDensity(1);
        drawVelocityToBuffer([grid.hVelArray, grid.vVelArray], drawBuffer);
        p.image(
          drawBuffer,
          gridX,
          gridY,
          gridSize * cellSize,
          gridSize * cellSize,
        );
        break;
        case drawingFlags.temp:
          drawTemperatureToBuffer(grid.temperatureArray, drawBuffer);
          p.image(
            drawBuffer,
            gridX,
            gridY,
            gridSize * cellSize,
            gridSize * cellSize,
          );
          break;
      case drawingFlags.smoke:
        drawSmokeToBuffer(grid.sootConcentrationArray, drawBuffer);
        p.image(
          drawBuffer,
          gridX,
          gridY,
          gridSize * cellSize,
          gridSize * cellSize,
        );
        break;
      default:
        break;
    }

/*     for (let j = 0; j < gridSize; j++) {
      for (let i = 0; i < gridSize; i++) {
          const index = grid.getIndex(i,j)
          if(grid.cellLabels[index]==grid.cellLabelsEnum.solid){
              p.fill(60,60,60)
              p.stroke(60,60,60)
              p.stroke(60,60,60)
              p.square(gridX+(i)*cellSize, gridY+(j)*cellSize, cellSize)
          }
          
      }
    } */

    if (flags.displayingVelocity) {
      drawVelocityVectors(2);
    }

    if(p.frameCount%15==0){
      framerate = Math.floor(p.frameRate())
      velocityAdvectionTime = grid.currentVelocityAdvectionTime.toFixed(3)
      sootAdvectionTime = grid.currentSootAdvectionTime.toFixed(3)
      pressureSolveTime = grid.currentPressureSolveTime.toFixed(3)
      pressureUpdateTime = grid.currentPressureUpdateTime.toFixed(3)
    }

    showingStats && drawStatistics(15)
    


    let end = Date.now();

  };


  function drawStatistics(textSize){

    if(p.frameCount%60==0){
      framerate = Math.floor(p.frameRate())
    }
    p.textSize(textSize)
    p.textAlign(p.LEFT)
    p.fill(66,66,66)
    p.stroke(30,30,30)
    p.text(`FPS: ${framerate}`, cellSize+2,cellSize+textSize)
    p.text(`Iterations : ${grid.currentPCGIterations}`, cellSize+2,cellSize+2*textSize)
    p.text(`Cells : ${gridSize*gridSize}`, cellSize+2,cellSize+3*textSize)
    p.text(`Velocity advection : ${velocityAdvectionTime} s`, cellSize+2,cellSize+4*textSize)
    p.text(`Smoke advection : ${sootAdvectionTime} s`, cellSize+2,cellSize+5*textSize)
    p.text(`Pressure solve : ${pressureSolveTime} s`, cellSize+2,cellSize+6*textSize)
    p.text(`Pressure update : ${pressureUpdateTime} s`, cellSize+2,cellSize+7*textSize)
    //p.text(`Cells : ${gridSize*gridSize}`, cellSize,cellSize+3*textSize)


  }

  function drawVelocityVectorsToBuffer(simData, buffer) {

    buffer.loadPixels();

    for (let i = 0; i < simData[0].length; i++) {
      let hVel = simData[0][i];
      let vVel = simData[1][i];
      let p = i * 4;
      const f = (v, max) => {
        const x = Math.max(0, Math.min(max, v));
        return 255 * Math.sqrt(x / max);
      };
      const max = 10;
      const hex = 5 * f(density, max);
      buffer.pixels[p] = hex; // R
      buffer.pixels[p + 1] = hex; // G
      buffer.pixels[p + 2] = hex; // B
      buffer.pixels[p + 3] = hex; // A
    }

    buffer.updatePixels();
  }
  function drawSmokeToBuffer(simData, buffer) {

    buffer.loadPixels();

    for (let i = 0; i < simData.length; i++) {
      let density = simData[i]
      let p = i * 4;
      const f = (v, max) => {
        const x = Math.max(0, Math.min(max, v));
        return 255 * Math.pow(x / max, 0.5);
      };
      const max = 10;
      const hex = 4*f(density, max);
      buffer.pixels[p] = hex //smokeColour.r; // R
      buffer.pixels[p + 1] = hex //smokeColour.g; // G
      buffer.pixels[p + 2] = hex //smokeColour.b; // B
      buffer.pixels[p + 3] = hex; // A
    }

    buffer.updatePixels();
  }

  function drawPressureToBuffer(simData, buffer) {
    buffer.loadPixels();

    for (let i = 0; i < simData.length; i++) {
      let pressure = simData[i];
      let p = i * 4;
      const f = (v, max) => {
        const x = Math.max(0, Math.min(max, v));
        return 255 * Math.sqrt(x / max);
      };

      const max = 4;
      const red = pressure > 0 ? f(pressure, max) : 0;
      const blue = pressure < 0 ? f(-pressure, max) : 0;
      const hex = f(pressure, max);
      buffer.pixels[p] = red; // R
      buffer.pixels[p + 1] = 0; // G
      buffer.pixels[p + 2] = blue; // B
      buffer.pixels[p + 3] = 255; // A
    }

    buffer.updatePixels();
  }

  function drawTemperatureToBuffer(simData, buffer) {
    buffer.loadPixels();

    for (let i = 0; i < simData.length; i++) {
      let temp = simData[i];
      let p = i * 4;

      const [rHex, gHex, bHex] = getKelvinColor(temp, grid.ambientTemp, 0.4*grid.targetTemp);
      buffer.pixels[p] = rHex; // R
      buffer.pixels[p + 1] = gHex; // G
      buffer.pixels[p + 2] = bHex; // B
      buffer.pixels[p + 3] = rHex; // A
    }

    buffer.updatePixels();
  }
  function drawVelocityToBuffer(simData, buffer) {
    buffer.loadPixels();

    for (let i = 0; i < simData[0].length; i++) {
      const hVel =
        simData[0][(i % gridSize) + ~~(i / gridSize) * (1 + gridSize)];
      const vVel = simData[1][i];
      let p = i * 4;

      let rHex = 0;
      let gHex = 0;
      let bHex = 0;
      const f = (v, max) => {
        const x = Math.max(0, Math.min(max, v));
        return 255 * Math.sqrt(x / max);
      };
      const max = 1;
      rHex = hVel > 0 ? f(hVel, max) : 0;
      bHex = hVel < 0 ? f(-hVel, max) : 0;
      rHex += vVel > 0 ? f(vVel, max) / 2 : 0;
      gHex = vVel > 0 ? f(vVel, max) / 2 : 0;
      gHex += vVel < 0 ? f(-vVel, max) : 0;
      buffer.pixels[p] = rHex; // R
      buffer.pixels[p + 1] = gHex; // G
      buffer.pixels[p + 2] = bHex; // B
      buffer.pixels[p + 3] = 255; // A
    }

    buffer.updatePixels();
  }



  function getKelvinColor(kelvin, minK = 1000, maxK = 10000) {
    // 1. Normalize t between 0 and 1
    let t = (kelvin - minK) / (maxK - minK);
    t = Math.max(0, Math.min(1, t));

    // 2. Apply increasing derivative (Quadratic Ease-In)
    // This makes the transition to Red "accelerate" as it gets hotter.
    t = Math.pow(t, 2);

    let r, g, b;

    if (t < 0.25) {
      // First Half: Blue (0,0,255) to White (255,255,255)
      let subT = t * 4; // Scale to 0-1 range for this segment
      r = Math.floor(255 * subT);
      g = Math.floor(255 * subT);
      b = 255;
    } else {
      // Second Half: White (255,255,255) to Red (255,0,0)
      let subT = (t - 0.5) * 4; // Scale to 0-1 range for this segment
      r = 255;
      g = Math.floor(255 * (1 - subT));
      b = Math.floor(255 * (1 - subT));
    }

    return [r, g, b];
  }

  function changeVelocity(prevX, prevY) {
    const mouseDirX = p.mouseX - prevX;
    const mouseDirY = p.mouseY - prevY;

    const radius = cellSize * 2;
    const minCol = Math.round((p.mouseX - gridX - radius) / cellSize);
    const maxCol = Math.round((p.mouseX - gridX + radius) / cellSize);
    const minRow = Math.round((p.mouseY - gridY - radius) / cellSize);
    const maxRow = Math.round((p.mouseY - gridY + radius) / cellSize);
    const mult = 0.5;
    if (Math.abs(mouseDirX) > 0.2 || Math.abs(mouseDirY) > 0.2) {
      for (
        let j = Math.max(minRow, 0);
        j <= Math.min(maxRow, gridSize - 1);
        j++
      ) {
        for (
          let i = Math.max(minCol, 0);
          i <= Math.min(maxCol, gridSize - 1);
          i++
        ) {
          if(grid.cellLabels[i+j*gridSize-1]==grid.cellLabelsEnum.fluid && grid.cellLabels[i+j*gridSize-gridSize]==grid.cellLabelsEnum.fluid){
            const index = i+j*gridSize;
            const strength = 0.75;

            const dx =
              p.lerp(grid.hVelArray[i+j*(gridSize+1)], mouseDirX, strength) *
              mult;

            const dy = p.lerp(grid.vVelArray[index], mouseDirY, strength) * mult;
            grid.hVelArray[i+j*(gridSize+1)] =
              dx + grid.hVelArray[i+j*(gridSize+1)];
            grid.vVelArray[index] = dy + grid.vVelArray[index];
          }

        }
      }
    }

  }

  function addSoot(){
    const i = Math.floor((p.mouseX - gridX) / cellSize);
    const j = Math.floor((p.mouseY - gridY) / cellSize);
    if(grid.cellLabels[i+j*gridSize]==grid.cellLabelsEnum.fluid){
      grid.addTemperature(i, j);
      grid.addSoot(i, j);
    

      if (i - 1 > 0) {
        grid.addTemperature(i - 1, j);
        grid.addSoot(i - 1, j);
      }
      if (i + 1 < gridSize-1) {
        grid.addTemperature(i + 1, j);
        grid.addSoot(i + 1, j);
      }
      if (j - 1 > 0) {
        grid.addTemperature(i, j - 1);
        grid.addSoot(i, j - 1);
      }
      if (j + 1 < gridSize-1) {
        grid.addTemperature(i, j + 1);
        grid.addSoot(i, j + 1);
      }
    }
  }




  function drawGrid(grid) {
    p.stroke(255, 255, 255);
    p.fill(255, 255, 255);
    drawHEdges(grid);
    drawVEdges(grid);

  }

  function drawHEdges(grid) {
    for (let j = 0; j < gridSize + 1; j++) {
      for (let i = 0; i < gridSize; i++) {
        p.circle(gridX + (i + 0.5) * cellSize, gridY + j * cellSize, 2);
      }
    }
  }
  function drawVEdges(grid) {
    for (let j = 0; j < gridSize; j++) {
      for (let i = 0; i < gridSize + 1; i++) {
        p.circle(gridX + i * cellSize, gridY + (j + 0.5) * cellSize, 2);
      }
    }
  }
  function drawVelocityVectors(scale) {
    for (let i_ = 0; i_ < gridSize*gridSize; i_++) {
      const i = i_%gridSize
      const j = ~~(i_/gridSize)

      const h = grid.hVelArray[i+j*(gridSize+1)]
      const v = grid.vVelArray[i_]
        const rHex = 20*(Math.abs(h)+Math.abs(v))*0.5
        p.stroke(255, 255-rHex,255-rHex)

      if(h && grid.cellLabels[i_]==grid.cellLabelsEnum.fluid && grid.cellLabels[i_-1]==grid.cellLabelsEnum.fluid){
        p.line(
            gridX + cellSize * i,
            gridY + (j + 0.5) * cellSize,
            gridX + cellSize * i + h * scale,
            gridY + (j + 0.5) * cellSize,
          );
      }
      if(v && grid.cellLabels[i_]==grid.cellLabelsEnum.fluid && grid.cellLabels[i_-gridSize]==grid.cellLabelsEnum.fluid){

        p.line(
          gridX + (i + 0.5) * cellSize,
          gridY + j * cellSize,
          gridX + (i + 0.5) * cellSize,
          gridY + j * cellSize + v * scale,
        );
      }
      
    }
    //drawHVectors(scale);
    //drawVVectors(scale);
  }
  function drawHVectors(scale) {
    for (let j = 0; j < gridSize; j++) {
      for (let i = 0; i < gridSize + 1; i++) {
        const h = grid.hVelArray[grid.getIndexH(i, j)];
        if (h) {
          p.line(
            gridX + cellSize * i,
            gridY + (j + 0.5) * cellSize,
            gridX + cellSize * i + h * scale,
            gridY + (j + 0.5) * cellSize,
          );
        }
      }
    }
  }
  function drawVVectors(scale) {
    for (let j = 0; j < gridSize + 1; j++) {
      for (let i = 0; i < gridSize; i++) {
        const v = grid.vVelArray[j * gridSize + i];
        if (v) {
          p.line(
            gridX + (i + 0.5) * cellSize,
            gridY + j * cellSize,
            gridX + (i + 0.5) * cellSize,
            gridY + j * cellSize + v * scale,
          );
        }
      }
    }
  }







  function isOnGrid(x, y) {
    return (
      x >= gridX &&
      x <= gridX + cellSize * gridSize &&
      y >= gridY &&
      y <= gridY + cellSize * gridSize
    );
  }

  function screenToSpace(screenX, screenY) {
    return [(screenX - gridX) / cellSize, (screenY - gridY) / cellSize];
  }
  function spaceToScreen(spaceX, spaceY) {
    return [spaceX * cellSize + gridX, spaceY * cellSize + gridY];
  }

  function floorToNearest(num, nearest, gridOffset) {
    return Math.floor((num - gridOffset) / nearest) * nearest + gridOffset;
  }



};




