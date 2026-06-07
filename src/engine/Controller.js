import FluidGrid from "./FluidGrid";
import data from "./config.json" with {type:"json"}
class Controller{
    grid
    constructor(){
        this.grid=new FluidGrid(data.Display.gridSize)
    }

    setGridSize(gridSize){
        //this.grid = new FluidGrid(gridSize)
        this.grid.setupSimulation(gridSize)
        
    }

    setGravityEnabled(value){
        this.grid.gravityEnabled = value
    }
    setPCGIterations(value){
        this.grid.PCGMaxIter = parseInt(value)
    }

    setSootDensity(value){
        this.grid.sootDensity = parseFloat(value)
    }
    setAddSootRate(value){
        this.grid.addSootRate = parseFloat(value)
    }
    setRandomizeVelocity(value){
        console.log("set RandomizeVelocity to", value)
        this.grid.randomizeVel = value
    }

    startSimulation(){
        this.grid.start()
    }
    stopSimulation(){
        this.grid.stop()
    }
    resetSimulation(){
        this.grid.reset()
    }

    getGridSize(){
        return this.grid.gridSize
    }
    getGrid(){
        return this.grid
    }
    getTargetTemperature(){
        return this.grid.targetTemp
    }
    setTargetTemperature(value){
        
        this.grid.targetTemp = parseInt(value)+273
    }
    getPCGIterations(){
        return this.grid.PCGMaxIter
    }
    getAddSootRate(){
        return this.grid.addSootRate
    }







    
}

const controller = new Controller()
export default controller

