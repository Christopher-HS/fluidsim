import FluidGrid from "./FluidGrid.js";
import {Pane} from './js/tweakpane-4.0.5.min.js';
import { absoluteMax } from "./solvers.js";
import { loadConfig } from "./util.js";

const config = await loadConfig();

let sketch = function(p){

    let prevMouse = []
    const flags = {
        displayingVelocity : true,

    }
    const drawingFlags = {
        pressure : false,
        velocity: false,
        smoke: true,
        temp: false,
    }
    const gridX = config.Display.gridX
    const gridY = config.Display.gridY
    const gridSize = config.Display.gridSize //cells
    const cellSize = config.Display.cellSize
    const pane = new Pane();
    const grid = new FluidGrid(gridSize);



    let redDyeLocations = []
    let points = []
    let highlightVEdges = []    
    let highlightHEdges = []  
    let backtrackedPoints = []  
    

    p.setup = function() {
        p.createCanvas(gridSize*cellSize+2*gridX, gridSize*cellSize+2*gridY);
        p.frameRate(60)
        //p.noSmooth();
        p.pixelDensity(1)

        p.textSize(10);
        p.textAlign(p.CENTER, p.CENTER)
        const velocity = {
            horizontal: 0,
            vertical: 0
        }

        

        

        const startButton = pane.addButton({
            title:"Start"
        })
        startButton.on('click', ()=>{
            grid.step(true)
        })
        const stepButton = pane.addButton({
            title:"step"
        })
        stepButton.on('click', ()=>{
            grid.step(false)
        })

        const stopButton = pane.addButton({
            title:"Stop"
        })
        stopButton.on('click', ()=>{
            grid.stop()
        })

        const resetButton = pane.addButton({
            title:"reset"
        })
        resetButton.on('click', ()=>{
            redDyeLocations = []
            grid.reset()
        })
        pane.addBinding(drawingFlags, "pressure");
        pane.addBinding(drawingFlags, "velocity");
        pane.addBinding(drawingFlags, "smoke");
        pane.addBinding(drawingFlags, "temp");


        const toggleVelocityButton = pane.addButton({
            title:"toggle velocity"
        })
        toggleVelocityButton.on('click', ()=>{
            flags.displayingVelocity = !flags.displayingVelocity
        })

        prevMouse = [p.mouseX, p.mouseY]
    }

    p.mouseClicked = function(){
        if(isOnGrid(p.mouseX, p.mouseY)){

            //points.push([p.mouseX, p.mouseY])
            //highlightVEdges.push(...grid.getNearestVEdges((p.mouseX-gridX)/30, (p.mouseY-gridY)/30))
            //highlightHEdges.push(...grid.getNearestHEdges((p.mouseX-gridX)/30, (p.mouseY-gridY)/30))
            //backtrackedPoints.push(grid.advectU((p.mouseX-gridX)/30, (p.mouseY-gridY)/30))
        }

        
    }

    p.mousePressed = function(){
        if(isOnGrid(p.mouseX, p.mouseY)){
            //console.log(p.mouseButton.center)
            if(p.mouseButton.center){
                grid.gravityEnabled = !grid.gravityEnabled
            }

            if(p.mouseButton.right){
                //grid.project()
                //console.log("pressure added")
                //grid.addPressure((p.mouseX-gridX)/cellSize, (p.mouseY-gridY)/cellSize, 100)

/*                 const po = screenToSpace(p.mouseX, p.mouseY)
                const po1 = [floorToNearest(p.mouseX, cellSize, gridX),floorToNearest(p.mouseY, cellSize, gridY) ]
                console.log(po)
                points.push([po1[0]+cellSize/2,po1[1]+cellSize/2])
                console.log("grid point: "+[Math.floor(po[0]), Math.floor(po[1])])
                const [[interp, [p00, p10, p01, p11]], ad] = grid.advectQ_(Math.floor(po[0]), Math.floor(po[1]),grid.temperatureArray)
                //const ad2 = [Math.floor(po[0]), Math.floor(po[1])+0.5]
                console.log("value at point: ", grid.temperatureArray[grid.getIndex(Math.floor(po[0]), Math.floor(po[1]))])

                console.log("advected point: ",ad)
                console.log("value at advected point : ",interp)
                points.push([gridX+p00[0]*cellSize,gridY+p00[1]*cellSize])
                points.push([gridX+p10[0]*cellSize,gridY+p10[1]*cellSize])
                points.push([gridX+p01[0]*cellSize,gridY+p01[1]*cellSize])
                points.push([gridX+p11[0]*cellSize,gridY+p11[1]*cellSize]) */




/*                 const po = screenToSpace(p.mouseX, p.mouseY)
                const po1 = [floorToNearest(p.mouseX, cellSize, gridX),floorToNearest(p.mouseY, cellSize, gridY)+cellSize/2 ]
                console.log(po)
                points.push([po1[0],po1[1]])
                console.log("hor point: "+[Math.floor(po[0]), Math.floor(po[1])])
                const ad = grid.advectVelocity_(Math.floor(po[0]), Math.floor(po[1]),grid.hVelArray)[1]
                const ad2 = [Math.floor(po[0]), Math.floor(po[1])+0.5]
                console.log("value at point: ", grid.hVelArray[grid.getIndexH(Math.floor(po[0]), Math.floor(po[1]))])

                console.log("advected point: ",ad)
                const [interp, [p12, p22, p11, p21]] = grid.billinearInterpolateVelocity(ad[0], ad[1], grid.hVelArray)
                console.log("interpolation points: ",p12, p22,p11,p21)
                console.log("interpolated Val: ", interp)
                points.push([gridX+p12[0]*cellSize,gridY+p12[1]*cellSize])
                points.push([gridX+p22[0]*cellSize,gridY+p22[1]*cellSize])
                points.push([gridX+p11[0]*cellSize,gridY+p11[1]*cellSize])
                points.push([gridX+p21[0]*cellSize,gridY+p21[1]*cellSize])  */

            }
        }
    }

    p.draw = function() {
        let start = Date.now()
        p.background(0);
        if(p.mouseIsPressed && isOnGrid(p.mouseX, p.mouseY)){
            if(p.mouseButton.left){
                changeVelocity(prevMouse[0], prevMouse[1])

            }
            if(p.mouseButton.right){

                //console.log("blue red dye")
                //grid.addBlueDye((p.mouseX-gridX)/cellSize, (p.mouseY-gridY)/cellSize, 100)
                //console.log("add smoke")
                const i = Math.floor((p.mouseX-gridX)/cellSize)
                const j = Math.floor((p.mouseY-gridY)/cellSize)

                grid.addTemperature(i, j)
                grid.addSoot(i,j)

                if(i-1>0){
                    grid.addTemperature(i-1, j)
                    grid.addSoot(i-1,j)  
                }
                if(i+1<gridSize){
                    grid.addTemperature(i+1, j)
                    grid.addSoot(i+1,j)  
                }
                if(j-1>0){
                    grid.addTemperature(i, j-1)
                    grid.addSoot(i,j-1)  
                }
                if(j+1<gridSize){
                    grid.addTemperature(i, j+1)
                    grid.addSoot(i,j+1)  
                }

            }
            if(p.mouseButton.center){
                console.log("added red dye")
                grid.addRedDye((p.mouseX-gridX)/cellSize, (p.mouseY-gridY)/cellSize, 100)

            }

        }
        prevMouse = [p.mouseX, p.mouseY]   
        //console.log(prevMouse)
   
        switch (true) {
            case drawingFlags.pressure:
                const pressureBuffer = p.createGraphics(gridSize, gridSize)
                pressureBuffer.pixelDensity(1)
                drawPressureToBuffer(grid.pressureArray, pressureBuffer)
                p.image(pressureBuffer, gridX, gridY, gridSize*cellSize, gridSize*cellSize)
                break;
            case drawingFlags.velocity:
                const velocityBuffer = p.createGraphics(gridSize, gridSize)
                velocityBuffer.pixelDensity(1)
                drawVelocityToBuffer([grid.hVelArray, grid.vVelArray], velocityBuffer)
                p.image(velocityBuffer, gridX, gridY, gridSize*cellSize, gridSize*cellSize)
                break;
            case drawingFlags.smoke:
                let smokeBuffer = p.createGraphics(gridSize, gridSize)
                smokeBuffer.pixelDensity(1)
                drawSmokeToBuffer(grid.sootConcentrationArray, smokeBuffer)
                p.image(smokeBuffer, gridX, gridY, gridSize*cellSize, gridSize*cellSize)
                break;
            case drawingFlags.temp:
                const temperatureBuffer = p.createGraphics(gridSize, gridSize)
                temperatureBuffer.pixelDensity(1)
                drawTemperatureToBuffer(grid.temperatureArray, temperatureBuffer)
                p.image(temperatureBuffer, gridX, gridY, gridSize*cellSize, gridSize*cellSize)
                break;
            default:
                break;
        }
        //drawColour()

/*         for (let j = 0; j < gridSize; j++) {
            for (let i = 0; i < gridSize; i++) {
                const index = grid.getIndex(i,j)
                if(i == 0 || j==0 || i==gridSize-1 ||j==gridSize-1){
                    p.fill(60,60,60)
                    p.stroke(60,60,60)
                    p.stroke(60,60,60)
                    p.square(gridX+(i)*cellSize, gridY+(j)*cellSize, cellSize)
                }
                
            }
            
        } */

        if(flags.displayingVelocity){
            drawVelocityVectors(10)
        }


        //drawGrid(grid)

/*         for (let i = 0; i < gridSize*gridSize; i++) {
            
            p.fill(255,255,255)
            p.stroke(255,255,255)
            p.textSize(cellSize*0.25)
            p.text(Math.round(grid.pressureArray[i]), gridX+(i%gridSize)*cellSize+cellSize/2, gridY+ (~~(i/gridSize))*cellSize+cellSize/2)
            
        } */

        //drawHighlightVEdges()       
        //drawHighlightHEdges()     

        

        drawPoints()
        let end = Date.now()
        console.log("draw took: "+(end-start)+"ms")

    



            

    } 
    
    function drawSmokeToBuffer(simData, buffer) {
        //buffer.drawingContext.imageSmoothingEnabled = false;

        buffer.loadPixels();

        for (let i = 0; i < simData.length; i++) {
            let density = simData[i];
            let p = i * 4;
            const f = (v,max)=>{
                const x=Math.max(0,Math.min(max,v))
                return 255*Math.sqrt(x/max)

            }
            const max = 10
            const hex = 5*f(density, max)
            buffer.pixels[p]     = hex; // R
            buffer.pixels[p + 1] = hex; // G
            buffer.pixels[p + 2] = hex; // B
            buffer.pixels[p + 3] = hex;     // A
        }

        buffer.updatePixels();
    }

    function drawPressureToBuffer(simData, buffer) {
        buffer.loadPixels();

        for (let i = 0; i < simData.length; i++) {
            let pressure = simData[i];
            let p = i * 4;
            const f = (v,max)=>{
                const x=Math.max(0,Math.min(max,v))
                return 255*Math.sqrt(x/max)

            }
            
            const max = 4
            const red = pressure > 0 ? f(pressure,max) : 0
            const blue = pressure < 0 ? f(-pressure,max) : 0
            const hex = f(pressure, max)
            buffer.pixels[p]     = red; // R
            buffer.pixels[p + 1] = 0; // G
            buffer.pixels[p + 2] = blue; // B
            buffer.pixels[p + 3] = 255;     // A
        }

        buffer.updatePixels();
    }

    function drawTemperatureToBuffer(simData, buffer) {
        buffer.loadPixels();

        for (let i = 0; i < simData.length; i++) {
            let temp = simData[i];
            let p = i * 4;


            const [rHex, gHex, bHex] = getKelvinColor(temp, 273, 300)
            buffer.pixels[p]     = rHex; // R
            buffer.pixels[p + 1] = gHex; // G
            buffer.pixels[p + 2] = bHex; // B
            buffer.pixels[p + 3] = 255;     // A

        }

        buffer.updatePixels();
    }
    function drawVelocityToBuffer(simData, buffer) {
        buffer.loadPixels();

        for (let i = 0; i < simData[0].length; i++) {
            const hVel = simData[0][i%gridSize+(~~(i/gridSize))*(1+gridSize)];
            const vVel = simData[1][i];
            let p = i * 4;

            let rHex = 0;
            let gHex = 0;
            let bHex = 0
            const f = (v,max)=>{
                const x=Math.max(0,Math.min(max,v))
                return 255*Math.sqrt(x/max)

            }
            const max = 1
            rHex = hVel > 0 ? f(hVel, max): 0
            bHex = hVel < 0 ? f(-hVel, max): 0
            rHex += vVel > 0 ? f(vVel, max)/2: 0
            gHex = vVel > 0 ? f(vVel, max)/2: 0
            gHex += vVel < 0 ? f(-vVel, max): 0
            buffer.pixels[p]     = rHex; // R
            buffer.pixels[p + 1] = gHex; // G
            buffer.pixels[p + 2] = bHex; // B
            buffer.pixels[p + 3] = 255;     // A

        }

        buffer.updatePixels();
    }





    

    p.keyPressed = function(key){
        switch (key.key) {
            case "ArrowRight":
             grid.hVelArray = new Float64Array(gridSize*(gridSize+1)).fill(1/2)
                break;
            
            case "ArrowLeft":
                grid.hVelArray = new Float64Array(gridSize*(gridSize+1)).fill(-1/2)

                break

            case "ArrowDown":
                   grid.vVelArray = new Float64Array(gridSize*(gridSize+1)).fill(1/2)

                break
            case "ArrowUp":
                grid.vVelArray = new Float64Array(gridSize*(gridSize+1)).fill(-1/20)

                break
            case " ":


                console.log("negdiv: ",grid.calculateNegativeDivergence())
                grid.project()
                console.log("pressure: ",grid.pressureArray)
                console.log("hvel: ",grid.hVelArray)
                console.log("vvel: ",grid.vVelArray)
                console.log("max vVel: ", absoluteMax(grid.vVelArray))
                console.log("soot: ",grid.sootConcentrationArray)
                console.log("temp: ",grid.temperatureArray)
/*                 const originalPoint = [Math.floor((p.mouseX-gridX)/cellSize), Math.floor((p.mouseY-gridY)/cellSize)]
                points.push([originalPoint[0]*cellSize+gridX+cellSize/2, originalPoint[1]*cellSize+gridY])
                //console.log("X: "+Math.floor((p.mouseX-gridX)/30))
                //console.log("Y: "+Math.floor((p.mouseY-gridY)/30))
                const res = grid.advectVelocity_(Math.floor((p.mouseX-gridX)/cellSize), Math.floor((p.mouseY-gridY)/cellSize), grid.vVelArray)
                const newPoint = res[1]
                console.log(grid.billinearInterpolateVelocity(res[1][0], res[1][1],grid.vVelArray)[1])
                points.push([newPoint[0]*cellSize+gridX, newPoint[1]*cellSize+gridY])
                const vel = res[0]
                console.log(vel)
                console.log(newPoint) */


                break
            case "n":
                grid.calculateNegativeDivergence()
                console.log(grid.negDivergence)
                break

            default:
                break;
        }

    }

    function drawColour(){

        drawingFlags.pressure && drawPressure()
        drawingFlags.velocity && drawVelocity()
        drawingFlags.smoke && drawSmoke()
        drawingFlags.temp && drawTemperature()



    }

    function drawTemperature(){
        for (let j = 0; j < gridSize; j++) {
            for (let i = 0; i < gridSize; i++) {
                const temp = grid.temperatureArray[grid.getIndex(i,j)]
                p.fill(getKelvinColor(temp, 273, 275))
                p.stroke(getKelvinColor(temp, 273, 275))
                p.textSize(10)
                p.text(Math.round(temp), gridX+(i)*cellSize+cellSize/2, gridY+(j)*cellSize+cellSize/2)
                //p.square(gridX+(i)*cellSize, gridY+(j)*cellSize, cellSize)

                
            }
            
        }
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
            let subT = t * 2; // Scale to 0-1 range for this segment
            r = Math.floor(255 * subT);
            g = Math.floor(255 * subT);
            b = 255;
        } else {
            // Second Half: White (255,255,255) to Red (255,0,0)
            let subT = (t - 0.5) * 2; // Scale to 0-1 range for this segment
            r = 255;
            g = Math.floor(255 * (1 - subT));
            b = Math.floor(255 * (1 - subT));
        }

        return [r, g, b];
    }

    function changeVelocity(prevX, prevY){
        const mouseDirX = p.mouseX-prevX
        const mouseDirY = p.mouseY-prevY

        //console.log(mouseDirX)
        const radius = cellSize*2
        const minCol = Math.round((p.mouseX-gridX-radius)/cellSize)
        const maxCol = Math.round((p.mouseX-gridX+radius)/cellSize)
        const minRow = Math.round((p.mouseY-gridY-radius)/cellSize)
        const maxRow = Math.round((p.mouseY-gridY+radius)/cellSize)
        const mult = 0.75
        if(Math.abs(mouseDirX)>0.2 || Math.abs(mouseDirY)>0.2){
            for (let j = Math.max(minRow,0); j <= Math.min(maxRow, gridSize-1); j++) {
                for (let i = Math.max(minCol,0); i <= Math.min(maxCol, gridSize-1); i++) {
                    const index = grid.getIndex(i,j)
                    const strength = 0.75
                    //console.log("lerp i: ",grid.getIndexH(i,j))
                    
                    const dx = p.lerp(grid.hVelArray[grid.getIndexH(i,j)], mouseDirX,strength)*mult
                
                    const dy = p.lerp(grid.vVelArray[index], mouseDirY,strength)*mult
                    grid.hVelArray[grid.getIndexH(i,j)] = dx+grid.hVelArray[grid.getIndexH(i,j)]
                    grid.vVelArray[index] = dy+grid.vVelArray[index]
                    
                }
                
            }
        }
        //console.log("mouseDir:"+mouseDir)
        //console.log("r: "+ radius+" min: " + Math.round(minCol) +"max: "+Math.round(maxCol))



    }

    function drawSmoke(){
        for (let j = 0; j < gridSize; j++) {
            for (let i = 0; i < gridSize; i++) {
                const soot = grid.sootConcentrationArray[grid.getIndex(i,j)]
            

                const f = (v,max)=>{
                    const x=Math.max(0,Math.min(max,v))
                    return 255*Math.sqrt(x/max)

                }
                const max = 2
                const rHex = f(soot, max)
                const bHex = f(soot, max)
                const gHex = f(soot, max)
                
                //console.log(rHex)


                p.fill(rHex,gHex,bHex)
                p.stroke(rHex,gHex,bHex)
                p.square(gridX+(i)*cellSize, gridY+(j)*cellSize, cellSize)
                
            }
            
        }
    }

    function drawVelocity(){
        for (let j = 0; j < gridSize; j++) {
            for (let i = 0; i < gridSize-1; i++) {
                const hVel = (grid.hVelArray[grid.getIndexH(i,j)]+grid.hVelArray[grid.getIndexH(i+1,j)])/2
                const vVel = (grid.vVelArray[grid.getIndex(i,j)]+grid.vVelArray[grid.getIndex(i+1,j)])/2
                
                let rHex = 0
                let gHex = 0
                let bHex = 0
                const f = (v,max)=>{
                    const x=Math.max(0,Math.min(max,v))
                    return 255*Math.sqrt(x/max)

                }
                const max = 1
                rHex = hVel > 0 ? f(hVel, max): 0
                bHex = hVel < 0 ? f(-hVel, max): 0
                rHex += vVel > 0 ? f(vVel, max): 0
                gHex = vVel > 0 ? f(vVel, max): 0
                gHex += vVel < 0 ? f(-vVel, max): 0



                p.fill(rHex,gHex,bHex)
                p.stroke(rHex,gHex,bHex)
                p.square(gridX+(i)*cellSize, gridY+(j)*cellSize, cellSize)
                
            }
            
        }
    }

    

    function drawGrid(grid){
        p.stroke(255,255,255)
        p.fill(255,255,255)
        drawHEdges(grid)
        drawVEdges(grid)
        //drawGridLabels()
 
    }

    function drawHEdges(grid){
        for (let j = 0; j < gridSize+1; j++) {
            for (let i = 0; i < gridSize; i++) {
                p.circle(gridX+(i+0.5)*cellSize, gridY+j*cellSize, 2)
                            

            }    
            
        } 
    }

    function drawVEdges(grid){
        for (let j = 0; j < gridSize; j++) {
            for (let i = 0; i < gridSize+1; i++) {
                            p.circle(gridX+i*cellSize, gridY+(j+0.5)*cellSize, 2)            

            }    
            
        } 
    }


    function drawPoints(){
        p.stroke("green")
        for (let i = 0; i < points.length; i++) {
            const point = points[i];
            //console.log(point)
            p.circle(point[0],point[1],4)
        }

    }


    function drawVelocityVectors(scale){
        p.stroke(255,255,255)
        drawHVectors(scale)
        drawVVectors(scale)
    }

    function drawHVectors(scale){
        for (let j = 0; j < gridSize; j++) {
            for (let i = 0; i < gridSize+1; i++) {
                const h = grid.hVelArray[grid.getIndexH(i,j)]
                if(h){
                    p.line(gridX+cellSize*i, gridY+(j+0.5)*cellSize,gridX+cellSize*i+h*scale, gridY+(j+0.5)*cellSize) 

                }
        
            }      
        } 
    }
    function drawVVectors(scale){
        for (let j = 0; j < gridSize+1; j++) {
            for (let i = 0; i < gridSize; i++) {
                const v = grid.vVelArray[j*gridSize+i]
                if(v){
                    p.line(gridX+(i+0.5)*cellSize, gridY+j*cellSize,gridX+(i+0.5)*cellSize, gridY+j*cellSize+v*scale) 
                }
                
        
            }      
        } 
    }



    function drawRedDye(){
        const redDyeArr = grid.redDyeArray
        for (let i = 0; i < gridSize; i++) {
            for (let j = 0; j < gridSize; j++) {
                const redDye = redDyeArr[grid.getIndex(i,j)]
                //console.log(redDye)
                const hex = Math.log(redDye+1)*33+20*(Math.random()-0.5)/2
                p.fill(hex,0,0)
                p.stroke(hex,0,0)
                p.square(gridX+(i)*cellSize, gridY+(j)*cellSize, cellSize)
                //p.text(Math.round(pa[grid.getIndex(i,j)])+"",gridX+(i+0.5)*cellSize, gridY+(j+0.5)*cellSize )

                
            }
            
        }

    }
    function drawBlueDye(){
        const blueDyeArr= grid.blueDyeArray
        for (let i = 0; i < gridSize; i++) {
            for (let j = 0; j < gridSize; j++) {
                const blueDye = blueDyeArr[grid.getIndex(i,j)]
                //console.log(redDye)
                const hex = Math.log(blueDye+1)*33+20*(Math.random()-0.5)/2
                p.fill(0,0,hex)
                p.stroke(hex,0,hex)
                p.square(gridX+(i)*cellSize, gridY+(j)*cellSize, cellSize)
                //p.text(Math.round(pa[grid.getIndex(i,j)])+"",gridX+(i+0.5)*cellSize, gridY+(j+0.5)*cellSize )

                
            }
            
        }

    }

    function drawDye(){
        const blueDyeArr= grid.blueDyeArray
        const redDyeArr= grid.redDyeArray
        for (let j = 0; j < gridSize; j++) {
            for (let i = 0; i < gridSize; i++) {
                const blueDye = blueDyeArr[grid.getIndex(i,j)]
                const redDye = redDyeArr[grid.getIndex(i,j)]
                //console.log(redDye)
                const bHex = Math.log(blueDye+1)*33+1*(Math.random()-0.5)
                const rHex = Math.log(redDye+1)*33+1*(Math.random()-0.5)
                p.fill(rHex,0,bHex)
                p.stroke(rHex,0,bHex)
                p.square(gridX+(i)*cellSize, gridY+(j)*cellSize, cellSize)
                //p.text(Math.round(pa[grid.getIndex(i,j)])+"",gridX+(i+0.5)*cellSize, gridY+(j+0.5)*cellSize )

                
            }
            
        }
    }

    function drawPressure(){
        const pa = grid.pressureArray

        for (let i = 0; i < gridSize; i++) {
            for (let j = 0; j < gridSize; j++) {
                

                const pressure = pa[grid.getIndex(i,j)]
                const f = (p,max)=>{
                    const x=Math.max(0,Math.min(max,p))
                    return 255*Math.sqrt(x/max)

                }
                const max = 4
                const red = pressure > 0 ? f(pressure,max) : 0
                const blue = pressure < 0 ? f(-pressure,max) : 0

                p.fill(red,0,blue)
                p.stroke(red, 0, blue)
                p.square(gridX+(i)*cellSize, gridY+(j)*cellSize, cellSize)
                //p.text(Math.round(pa[grid.getIndex(i,j)])+"",gridX+(i+0.5)*cellSize, gridY+(j+0.5)*cellSize )

                
            }
            
        }

        
    }
    

    function drawHighlightVEdges(){
        p.stroke("red")
        const cellSize = grid.dx
        const gridSize = grid.gridSize
        for (let k = 0; k< highlightVEdges.length; k++) {
            const i = highlightVEdges[k][0]
            const j = highlightVEdges[k][1]
            p.circle(gridX+i*cellSize, gridY+(j+0.5)*cellSize, 3)
            
        }
        p.stroke("black")
    }

    function drawHighlightHEdges(){
        p.stroke("blue")
        const cellSize = grid.dx
        const gridSize = grid.gridSize
        for (let k = 0; k< highlightHEdges.length; k++) {
            const i = highlightHEdges[k][0]
            const j = highlightHEdges[k][1]
            p.circle(gridX+(i+0.5)*cellSize, gridY+j*cellSize, 3)
            
        }
        p.stroke("black")
    }

    function isOnGrid(x,y){
        return x>=gridX && x<=gridX+cellSize*gridSize && y>=gridY && y<=gridY+cellSize*gridSize
    }

    function screenToSpace(screenX, screenY){
        return [(screenX-gridX)/cellSize, (screenY-gridY)/cellSize]
    }
    function spaceToScreen(spaceX, spaceY){
        return[(spaceX*cellSize+gridX), spaceY*cellSize+gridY]
    }

    function floorToNearest(num, nearest, gridOffset){
        return Math.floor(((num-gridOffset)/nearest))*nearest+gridOffset
    }
    function clearPoints(){
        points = []
        highlightHEdges = []
        highlightVEdges = []
        backtrackedPoints = []
    }

    function drawGridLabels(){
        p.stroke(100,100,100)
        p.textAlign(p.CENTER)
        for (let j = 0; j < gridSize; j++) {
            for (let i = 0; i < gridSize; i++) {
                if(grid.cellLabels[grid.getIndex(i,j)]==grid.cellLabelsEnum.solid){
                    p.fill(56,56,56, 100) 
                    p.text("S", gridX+(i+0.5)*cellSize,gridY+(j+0.5)*cellSize)
                }
                else if(grid.cellLabels[grid.getIndex(i,j)]==grid.cellLabelsEnum.fluid){
                    p.fill(14, 28, 179,40) 
                    p.text("F", gridX+(i+0.5)*cellSize,gridY+(j+0.5)*cellSize)

                }
                p.rect(gridX+i*cellSize, gridY+j*cellSize, cellSize, cellSize)
            }
            
        }
    }
}
new p5(sketch)


