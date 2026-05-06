import FluidGrid from "./FluidGrid.js";
import {Pane} from './js/tweakpane-4.0.5.min.js';
import { loadConfig } from "./util.js";

const config = await loadConfig();

let sketch = function(p){

    const cursor = [1,1]
    let prevMouse = []
    const flags = {
        displayingVelocity : true,
        persistentDye: false
    }
    const gridX = config.Display.gridX
    const gridY = config.Display.gridY
    const gridSize = config.Display.gridSize //cells
    const cellSize = config.Display.cellSize
    const pane = new Pane();
    const grid = new FluidGrid(gridSize);
/*     console.log(grid.forwardPropagation([0.1,0.2,0.1,0.2,-1.0,0.2,0.1,0.2,0.1], [
        1.4142135623730951,
        1.419506956657839,
        1.0111045970637629,
        1.419506956657839,
        1.429917834145357,
        1.028767053557528,
        1.0111045970637629,
        1.028767053557528,
        0.3320945382380045])
    ) */


    let redDyeLocations = []
    let points = []
    let highlightVEdges = []    
    let highlightHEdges = []  
    let backtrackedPoints = []  
    

    p.setup = function() {
        p.createCanvas(gridSize*cellSize+2*gridX, gridSize*cellSize+2*gridY);
        p.frameRate(60)

        p.textSize(10);
        p.textAlign(p.CENTER, p.CENTER)
        const velocity = {
            horizontal: 0,
            vertical: 0
        }

        pane.addBinding(velocity, 'horizontal')
        pane.addBinding(velocity, 'vertical')
        const setVelocityBtn = pane.addButton({
            title:"set velocity"
        })
        setVelocityBtn.on('click', ()=>{
            for (let i = 0; i < grid.hVelArray.length; i++) {
                grid.hVelArray[i] = velocity.horizontal
                grid.vVelArray[i] = velocity.vertical
                
            }
        })

        const clearGridBtn = pane.addButton({
            title:"clear grid"
        })
        clearGridBtn.on('click', ()=>{
            clearPoints()
        })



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
            console.log(p.mouseButton.center)
            if(flags.persistentDye && p.mouseButton.center){
                redDyeLocations.push([(p.mouseX-gridX)/30, (p.mouseY-gridY)/30])
            }

            if(p.mouseButton.right){
                //grid.project()
                //console.log("pressure added")
                //grid.addPressure((p.mouseX-gridX)/cellSize, (p.mouseY-gridY)/cellSize, 100)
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
        p.background(0);
        if(p.mouseIsPressed && isOnGrid(p.mouseX, p.mouseY)){
            if(p.mouseButton.left){
                changeVelocity(prevMouse[0], prevMouse[1])

            }
            if(p.mouseButton.right){
                //console.log("pressure added")
                //grid.addPressure((p.mouseX-gridX)/cellSize, (p.mouseY-gridY)/cellSize, 100)
                console.log("blue red dye")
                grid.addBlueDye((p.mouseX-gridX)/cellSize, (p.mouseY-gridY)/cellSize, 100)

            }
            if(p.mouseButton.center){
                console.log("added red dye")
                grid.addRedDye((p.mouseX-gridX)/cellSize, (p.mouseY-gridY)/cellSize, 100)
                grid.addRedDye((p.mouseX-gridX)/cellSize, (p.mouseY-gridY)/cellSize, 100)

            }

        }
        prevMouse = [p.mouseX, p.mouseY]   
        //console.log(prevMouse)
   
        drawColour()


        if(flags.displayingVelocity){
            drawVelocityVectors(1)

        }
        if(flags.persistentDye){
            for (let i = 0; i < redDyeLocations.length; i++) {
                //console.log("added: "+i)
                grid.addRedDye(redDyeLocations[i][0], redDyeLocations[i][1], 100)
                
            }
        }

        //drawGrid(grid)

        

        //drawHighlightVEdges()       
        //drawHighlightHEdges()     

        

        drawPoints()
        //drawPlaceVelocityBar(cursor[0], cursor[1], 4)




            

    }
    

    p.keyPressed = function(key){
        switch (key.key) {
            case "ArrowRight":
                cursor[0]+=1
                break;
            
            case "ArrowLeft":
                cursor[0]-=1
                break

            case "ArrowDown":
                cursor[1]+=1
                break
            case "ArrowUp":
                cursor[1]-=1
                break
            case " ":

                console.log(grid.hVelArray)
                console.log(grid.vVelArray)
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

            default:
                break;
        }

    }

    function drawColour(){

        //drawPressure()
        //drawVelocity()
        drawDye()
/*         const redDyeArr = grid.redDyeArray
        const pressureArr = grid.pressureArray
        
        for (let i = 0; i < gridSize; i++) {
            for (let j = 0; j < gridSize; j++) {

                const pressure = grid.pressureArray[grid.getIndex(i,j)]
                const pHex = Math.log(pressure+1)*33+20*(Math.random()-0.5)/2


                p.fill(pHex, pHex ,pHex)
                p.stroke(pHex, pHex ,pHex)
                p.square(gridX+(i)*cellSize, gridY+(j)*cellSize, cellSize)


            }
            
        } */

    }

    function changeVelocity(prevX, prevY){
        const mouseDirX = p.mouseX-prevX
        const mouseDirY = p.mouseY-prevY

        //console.log(mouseDirX)
        const radius = cellSize*1
        const minCol = Math.round((p.mouseX-gridX-radius)/cellSize)
        const maxCol = Math.round((p.mouseX-gridX+radius)/cellSize)
        const minRow = Math.round((p.mouseY-gridY-radius)/cellSize)
        const maxRow = Math.round((p.mouseY-gridY+radius)/cellSize)
        if(Math.abs(mouseDirX)>0.2 || Math.abs(mouseDirY)>0.2){
            for (let j = Math.max(minRow,0); j <= Math.min(maxRow, gridSize-1); j++) {
                for (let i = Math.max(minCol,0); i <= Math.min(maxCol, gridSize-1); i++) {
                    const index = grid.getIndex(i,j)
                    const strength = 0.1
                    //console.log("lerp i: ",grid.getIndexH(i,j))
                    
                    const dx = p.lerp(grid.hVelArray[grid.getIndexH(i,j)], mouseDirX,strength)/5
                
                    const dy = p.lerp(grid.vVelArray[index], mouseDirY,strength)/5
                    grid.hVelArray[grid.getIndexH(i,j)] = dx+grid.hVelArray[grid.getIndexH(i,j)]
                    grid.vVelArray[index] = dy+grid.vVelArray[index]+dy
                    
                }
                
            }
        }
        //console.log("mouseDir:"+mouseDir)
        //console.log("r: "+ radius+" min: " + Math.round(minCol) +"max: "+Math.round(maxCol))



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
                const max = 2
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


