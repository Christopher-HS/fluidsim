import FluidGrid from "./FluidGrid";
import data from "./config.json" with {type:"json"}
class Controller{
    grid
    constructor(){
        this.grid=new FluidGrid(data.Display.gridSize)
    }

    setGridSize(gridSize){
        //this.grid = new FluidGrid(gridSize)
        console.log("typeof gridSize", (typeof gridSize))
        this.grid.setGridSize(gridSize)
        console.log(this.grid.gridSize)

        this.grid.setupSimulation(gridSize)
        
    }

    setGravityEnabled(value){
        this.grid.gravityEnabled = value
    }
    setSootDensity(value){
        this.grid.sootDensity = value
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







    
}

const controller = new Controller()
export default controller

