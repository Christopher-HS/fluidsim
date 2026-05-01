import Vector2D from "./Vector2D.js";

export default class FluidGrid{
    animationFrameHandle

    dx = 30
    gridSize;
    g = 9.81 // m/s
    dt = 50 // ms
    scale = 1/this.dx; 
    lastTime = 0
    initialRedDyeArray;
    initialPressureArray;
    initialhVelArray;
    initialvVelArray;
    redDyeArray;
    pressureArray;
    hVelArray;
    vVelArray;

    constructor(gridSize){
        this.gridSize = gridSize
        this.redDyeArray = new Float64Array(gridSize*gridSize)
        this.pressureArray = new Float64Array(gridSize*gridSize)
        this.hVelArray = new Float64Array(gridSize*(gridSize+1))
        this.vVelArray = new Float64Array(gridSize*(gridSize+1))

        for (let i = 0; i < this.hVelArray.length; i++) {
            this.hVelArray[i]=0
            this.vVelArray[i]=0
            
        }
        for (let i = 0; i < this.pressureArray.length; i++) {
            this.pressureArray[i]= 0
            this.redDyeArray[i] = 0
            
        }
        //console.log(this.redDyeArray)
        this.initialRedDyeArray = [...this.redDyeArray]
        this.initialhVelArray = [...this.hVelArray]
        this.initialvVelArray = [...this.vVelArray]
        this.initialPressureArray = [...this.pressureArray]
        this.step = this.step.bind(this)
    }

    getAnimationFrameHandle(){
        return animationFrameHandle
    }

    step(iter) {

        this.animationFrameHandle = undefined
        //this.hVelArray = this.advectVelocity(this.hVelArray)
        //this.vVelArray = this.advectVelocity(this.vVelArray)
        this.pressureArray = this.advectQ(this.pressureArray)
        //this.redDyeArray = this.advectQ(this.redDyeArray)
        console.log(this.pressureArray)
        iter && this.start()
    }

    reset(){
        this.hVelArray = [...this.initialhVelArray]
        this.vVelArray = [...this.initialvVelArray]
        this.pressureArray = [...this.initialPressureArray]
        this.redDyeArray = [...this.initialRedDyeArray]
    }
    start(){
        if (!this.animationFrameHandle) {
            this.animationFrameHandle = requestAnimationFrame(this.step);
        }
    }
    stop(){
        if(this.animationFrameHandle){
            cancelAnimationFrame(this.animationFrameHandle)
            this.animationFrameHandle = undefined
            console.log(this.animationFrameHandle)
        }
    }

    addRedDye(x,y,amount){
        this.redDyeArray[this.getIndex(Math.floor(x),Math.floor(y))]+=amount
    }

    addPressure(x,y,amount){
        this.pressureArray[this.getIndex(Math.floor(x),Math.floor(y))]+=amount
    }


    getGridSize(){
        return this.gridSize
    }

    getIndex(i,j){
        return i + this.gridSize*j
    }


    advectVelocity(velocity){
        const nextQuantity = new Float64Array(velocity.length)

        for (let j = 1; j < this.gridSize-1; j++) {
            for (let i = 1; i < this.gridSize-1; i++) {
                const ad = this.advectVelocity_(i, j, velocity)[0]
                nextQuantity[this.getIndex(i,j)] = ad

                
            }
            
        }
        
        //console.log(nextQuantity)
        return nextQuantity
    }
    advectQ(currentQuantity){
        let nextQuantity = new Float64Array(currentQuantity.length)
        for (let j = 1; j < this.gridSize-1; j++) {
            for (let i = 1; i < this.gridSize-1; i++) {
                nextQuantity[this.getIndex(i,j)] = this.advectQ_(i, j, currentQuantity)
                
            }
            
        }
        return nextQuantity

    }
    advectRedDye(){
        let nextRedDye = new Float64Array(this.redDyeArray.length)
        for (let j = 1; j < this.gridSize-1; j++) {
            for (let i = 1; i < this.gridSize-1; i++) {
                nextRedDye[this.getIndex(i,j)] = this.billinearInterpolateQ(i+0.5,j+0.5, this.redDyeArray)
                
            }
            
        }
        return nextRedDye
    }

    advectPressure(){
        let nextPressure = new Float64Array(this.pressureArray.length)
        for (let j = 1; j < this.gridSize-1; j++) {
            for (let i = 1; i < this.gridSize-1; i++) {
                nextPressure[this.getIndex(i,j)] = this.billinearInterpolateQ(i+0.5,j+0.5, this.pressureArray)
                //console.log(this.advectQ(i+0.5,j+0.5))
                
            }
            
        }
        return nextPressure

    }


    advectQ_(i,j, quantity){
        const x = i+0.5
        const y = j+0.5
        const posxMid = x - 0.5*this.dt/1000*this.billinearInterpolateVelocity(x,y,this.hVelArray)[0]
        const posyMid = y - 0.5*this.dt/1000*this.billinearInterpolateVelocity(x,y,this.vVelArray)[0]
        const xp = x - this.dt/1000*this.billinearInterpolateVelocity(posxMid, posyMid, this.hVelArray)[0]
        const yp = y - this.dt/1000*this.billinearInterpolateVelocity(posxMid, posyMid, this.vVelArray)[0]

        console.log(this.billinearInterpolateQ(xp,yp, quantity))
        return this.billinearInterpolateQ(xp,yp, quantity)


    }

    advectVelocity_(i,j,velocity){
        let dx = 0
        let dy = 0
        if(velocity === this.hVelArray){
            //console.log("its hvel array")
            dy=0.5
        }
        else{
            //console.log("its vvel Array")
            dx=0.5
        }
        const x = i+dx
        const y = j+dy
        
        const x1 = x-this.dt/1000*this.getQuantity(i,j, this.hVelArray)
        const y1 = y-this.dt/1000*this.getQuantity(i,j, this.vVelArray)

        const x2 = x-this.dt/1000*(0.75*this.getQuantity(i,j, this.hVelArray)+0.25*this.billinearInterpolateVelocity(x1, y1, this.hVelArray)[0])
        const y2 = y-this.dt/1000*(0.75*this.getQuantity(i,j, this.vVelArray)+0.25*this.billinearInterpolateVelocity(x1, y1, this.vVelArray)[0])

        const xp = x - this.dt/1000*((2/9)*this.getQuantity(i,j, this.hVelArray)+(1/3)*this.billinearInterpolateVelocity(x1, y1, this.hVelArray)[0]+(4/9)*this.billinearInterpolateVelocity(x2, y2, this.hVelArray)[0])
        const yp = y - this.dt/1000*((2/9)*this.getQuantity(i,j, this.vVelArray)+(1/3)*this.billinearInterpolateVelocity(x1, y1, this.vVelArray)[0]+(4/9)*this.billinearInterpolateVelocity(x2, y2, this.vVelArray)[0])


        return [this.billinearInterpolateVelocity(xp,yp, velocity)[0], [xp,yp]]
    }

    advectVelocity__(i,j,velocity){
        let dx = 0
        let dy = 0
        if(velocity === this.hVelArray){
            //console.log("its hvel array")
            dy=0.5
        }
        else{
            //console.log("its vvel Array")
            dx=0.5
        }
        const x = i+dx
        const y = j+dy
        
        

        const posxMid = x - 0.5*this.dt/1000*this.getQuantity(i,j, this.hVelArray)
        const posyMid = y - 0.5*this.dt/1000*this.getQuantity(i,j, this.vVelArray)
        //const posxMid = x - 0.5*this.dt/1000*this.getDrivingVelocity(i,j,this.hVelArray)
        //const posyMid = y - 0.5*this.dt/1000*this.getDrivingVelocity(i,j, this.vVelArray)
        const xp = x - this.dt/1000*this.billinearInterpolateVelocity(posxMid, posyMid, this.hVelArray)[0]
        const yp = y - this.dt/1000*this.billinearInterpolateVelocity(posxMid, posyMid, this.vVelArray)[0]

        return [this.billinearInterpolateVelocity(xp,yp, velocity)[0], [xp,yp]]
    }

    getDrivingVelocity(i,j, velocity){
        return (velocity===this.vVelArray)&&(0.5*(this.getQuantity(i, j-1, velocity)+this.getQuantity(i, j+1, velocity))) || 0.5*(this.getQuantity(i-1,j,velocity)+this.getQuantity(i+1,j,velocity))


    }
    



    
    billinearInterpolateQ(x,y, currentQuantity){
        let x1 = (x-0.5)
        let y1 = (y-0.5)
        const i = Math.floor(x1)
        const j = Math.floor(y1)
        const a = (x-i-0.5)
        const b = (y-j-0.5)
        return ((1-a)*(1-b)*this.getQuantity(i,j, 
        currentQuantity)+a*(1-b)*this.getQuantity(i+1,j, 
        currentQuantity)+(1-a)*b*this.getQuantity(i,j+1, 
        currentQuantity)+a*b*this.getQuantity(i+1,j+1, currentQuantity))

    }

    getQuantity(i,j,quantityArray){
        return quantityArray[this.getIndex(i,j)]
    }





    billinearInterpolateVelocity(x,y,velocity){
        let dx = 0
        let dy = 0
        if(velocity === this.hVelArray){
            //console.log("its hvel array")
            dy=0.5
        }
        else{
            //console.log("its vvel Array")
            dx=0.5
        }

        
        const x1 = Math.floor(x-dx)+dx
        const y1 = Math.floor(y-dy)+dy
        const xDiry2 = (x1+1-x)*this.getQuantity(x1-dx,y1-dy, velocity)+(x-x1)*this.getQuantity(x1-dx+1,y1-dy,velocity)
        const xDiry1 = (x1+1-x)*this.getQuantity(x1-dx,y1-dy+1,velocity)+(x-x1)*this.getQuantity(x1-dx+1,y1-dy+1,velocity)

        //console.log( "vel: ", (y1+1-y)*xDiry1 + (y-y1)*xDiry2)
        return [((y1+1-y)*xDiry1 + (y-y1)*xDiry2), [[x1,y1],[x1+1, y1], [x1, y1+1], [x1+1,y1+1]]]
    }


    cellExists(i,j){
        return (i>=0 && j>=0 && i<this.gridSize && j<this.gridSize)
    }
    edgeExists(i,j){
        return (i>=0 && j>= 0 && i<this.hVelArray.length && j<this.vVelArray.length)
    }

    getNearestVEdges(x,y){
        const i = Math.floor(x)
        const j = Math.floor(y-0.5)
        return [[i,j], [i,j+1], [i+1,j], [i+1,j+1]]
    }

    getNearestHEdges(x,y){
        const i = Math.floor(x-0.5)
        const j = Math.floor(y)
        return [[i,j], [i,j+1], [i+1,j], [i+1,j+1]]
    }



}