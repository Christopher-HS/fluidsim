import Vector2D from "./Vector2D.js";
import { absoluteMax, add, copyFloat64, dot, scalarMult, subtractAverage, sum } from "./solvers.js";
import { loadConfig } from "./util.js";

export default class FluidGrid{
    animationFrameHandle


    gridSize;
    mult = 5
    g = 0.5*this.mult
    gravityEnabled = true
    ambientTemp = 273 //Kelvin
    targetTemp = 500
    addTempRate = 0.5*this.mult
    airDensity = 1
    sootDensity = 0.3
    addSootRate = 1*this.mult
    dt; // ms
    PGCtolerance
    PGCMaxIter
    initialRedDyeArray;
    initialPressureArray;
    initialhVelArray;
    initialvVelArray;
    redDyeArray;
    pressureArray;
    hVelArray;
    vVelArray;
    

    cellLabelsEnum = {
        "solid":0,
        "fluid":1,
        "air":2
    }

    constructor(gridSize){
        this.gridSize = gridSize
        this.redDyeArray = new Float64Array(gridSize*gridSize)
        this.blueDyeArray = new Float64Array(gridSize*gridSize)
        this.pressureArray = new Float64Array(gridSize*gridSize)
        this.hVelArray = new Float64Array(gridSize*(gridSize+1))
        this.vVelArray = new Float64Array(gridSize*(gridSize+1))
        this.temperatureArray = new Float64Array(gridSize*gridSize).fill(this.ambientTemp)
        this.sootConcentrationArray = new Float64Array(gridSize*gridSize)
        

        this.redDyeArrayBuffer = new Float64Array(gridSize*gridSize)
        this.blueDyeArrayBuffer = new Float64Array(gridSize*gridSize)
        this.pressureArrayBuffer = new Float64Array(gridSize*gridSize)
        this.hVelArrayBuffer = new Float64Array(gridSize*(gridSize+1))
        this.vVelArrayBuffer = new Float64Array(gridSize*(gridSize+1))
        this.temperatureArrayBuffer = new Float64Array(gridSize*gridSize).fill(this.ambientTemp)
        this.sootConcentrationArrayBuffer = new Float64Array(gridSize*gridSize)
        this.negativeDivergenceBuffer = new Float64Array(gridSize*gridSize)
        this.forwardSubstitutionBuffer = new Float64Array(gridSize*gridSize)
        this.backwardSubstitutionBuffer = new Float64Array(gridSize*gridSize)
        this.preconditionerBuffer = new Float64Array(gridSize*gridSize)
        this.applyABuffer = new Float64Array(gridSize*gridSize)
        this.scalarMultBuffer = new Float64Array(gridSize*gridSize)
        this.addBuffer = new Float64Array(gridSize*gridSize)
        this.sBuffer = new Float64Array(gridSize*gridSize)
        this.zBuffer = new Float64Array(gridSize*gridSize)
        
        




        loadConfig().then((config)=>{
            //console.log(config)
            this.dt = config.Simulation.timestep
            this.PCGtolerance = config.Simulation.PCG.tolerance
            this.PCGMaxIter = config.Simulation.PCG.maxiterations
        })
        
        


        this.cellLabels = new Int8Array(gridSize*gridSize)
        for (let j = 0; j < gridSize; j++) {
            for (let i = 0; i < gridSize; i++) {
                if(i==0 || i==gridSize-1 || j==0 ||j==gridSize-1){
                    this.cellLabels[i+j*this.gridSize] = 0
                }
                else{
                    this.cellLabels[i+j*this.gridSize] = 1
                }
            
            }
            
        }


        this.bArray = new Float64Array(gridSize*gridSize)
        this.AdiagArray = new Float64Array(gridSize*gridSize)
        this.AxArray = new Float64Array(gridSize*gridSize)
        this.AyArray = new Float64Array(gridSize*gridSize)
        this.EArray = new Float64Array(gridSize*gridSize)
        this.setupAMatrix()
        this.preconditioner = new Float64Array(gridSize*gridSize)
        this.calculateMIC0Preconditioner(0.97, 0.25)
        this.negDivergence = new Float64Array(gridSize*gridSize)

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

        let prevTime = Date.now()
        let temp = this.hVelArray
        this.hVelArray = this.advectVelocity(this.hVelArray)
        this.hVelArrayBuffer = temp
        temp = this.vVelArray
        this.vVelArray = this.advectVelocity(this.vVelArray)
        this.vVelArrayBuffer = temp
        this.gravityEnabled && this.calcGravity((this.sootDensity-this.airDensity)/this.airDensity, (1/this.ambientTemp))
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid && this.cellLabels[i+1]==this.cellLabelsEnum.fluid){
                this.hVelArray[i%this.gridSize+(~~(i/this.gridSize))*(this.gridSize+1)+1]+=0.05
            }
            
        }
        
        this.temperatureArray = this.advectQ(this.temperatureArray, this.ambientTemp)
        this.sootConcentrationArray = this.advectQ(this.sootConcentrationArray)

        console.log("advection time: ",(Date.now()-prevTime)/1000)
        prevTime = Date.now()
        this.project()
        console.log("proj time: ",(Date.now()-prevTime)/1000)


        //this.pressureArray = this.advectQ(this.pressureArray)

        //console.log(this.pressureArray)
        iter && this.start()
    }

    reset(){
        this.hVelArray = [...this.initialhVelArray]
        this.vVelArray = [...this.initialvVelArray]
        this.pressureArray = [...this.initialPressureArray]
        this.redDyeArray = [...this.initialRedDyeArray]
        this.blueDyeArray = [...this.initialRedDyeArray]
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

    calcFluidDensity(i,j){
/*         if(this.cellLabels[i+j*this.gridSize]==this.cellLabelsEnum.fluid && this.cellLabels[i+(j-1)*this.gridSize]==this.cellLabelsEnum.fluid){
            //const s = (this.sootConcentrationArray[this.getIndex(i,j)]+this.sootConcentrationArray[this.getIndex(i,j-1)])*0.5
            //const t = (this.temperatureArray[this.getIndex(i,j)]+this.temperatureArray[this.getIndex(i,j-1)])*0.5
            //const p = this.airDensity*(1+s*(this.sootDensity-this.airDensity)/this.airDensity -(1/this.ambientTemp)*(t-this.ambientTemp))
            //console.log(p)
           // return p < 0.05*this.airDensity ? 0.05*this.airDensity : p
            return this.airDensity
        } */

        return this.airDensity
    }

    calcGravity(a,b){
        
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid && this.cellLabels[i-this.gridSize]==this.cellLabelsEnum.fluid){

                const s = (this.sootConcentrationArray[i]+this.sootConcentrationArray[i-this.gridSize])*0.5
                const t = (this.temperatureArray[i]+this.temperatureArray[i-this.gridSize])*0.5
                this.vVelArray[i]+=(a*s*s-b*(t-this.ambientTemp))*this.dt/1000*this.g

                //this.vVelArrayBuffer[i+j*this.gridSize]+=this.dt/1000*this.g

                
            }

        }
            
        
        return this.vVelArrayBuffer
    }

    addTemperature(i,j){
        this.temperatureArray[i+j*this.gridSize]+=(1-Math.exp(-this.addTempRate*this.dt/1000))*(this.targetTemp-this.temperatureArray[i+j*this.gridSize])
    }
    addSoot(i,j){
        this.sootConcentrationArray[i+j*this.gridSize]=this.sootConcentrationArray[i+j*this.gridSize]+this.addSootRate*this.dt/1000
        //console.log("soot added", this.sootConcentrationArray[index])

    }
    decaySmoke(rate){
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid) {
                this.temperatureArray[i] *= this.temperatureArray[i]<=273?1:Math.exp(-rate/10*this.dt/1000)
                this.sootConcentrationArray[i] *= Math.exp(-rate*this.dt/1000)
            }
            
        }
    }


    addRedDye(x,y,amount){
        this.redDyeArray[this.getIndex(Math.floor(x),Math.floor(y))]+=amount
    }

    addBlueDye(x,y,amount){
        this.blueDyeArray[this.getIndex(Math.floor(x),Math.floor(y))]+=amount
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
    getIndexH(i,j){
        return i + j*(this.gridSize+1)
    }
    getValue(i,j,arr){
        return i<0||j<0||i>=this.gridSize||j>=this.gridSize ? -1 : arr[i+j*this.gridSize]
    }

    getBuffer(array){
        switch (true) {
            case (array===this.negativeDivergence):
                return this.negativeDivergenceBuffer
                break;
        
            case (array===this.pressureArray):
                return this.pressureArrayBuffer
                break;
            case (array===this.hVelArray):
                return this.hVelArrayBuffer
                break;
            case (array===this.vVelArray):
                return this.vVelArrayBuffer
                break;
            case (array===this.temperatureArray):
                return this.temperatureArrayBuffer
                break;
            case (array===this.sootConcentrationArray):
                return this.sootConcentrationArrayBuffer
                break;
        
            default:
                console.log("no buffer exists");
        }

    }


    advectVelocity(velocity){
        const nextQuantity = this.getBuffer(velocity)
        if(velocity===this.hVelArray){
            for (let i = 0; i < this.gridSize*(this.gridSize); i++) {
                if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                    const ad = this.advectVelocity_(i,velocity)

                    nextQuantity[i%this.gridSize + (~~(i/this.gridSize))*(this.gridSize+1)] = ad

                }
                
            }
/*             for (let j = 1; j < this.gridSize-1; j++) {
                for (let i = 1; i < this.gridSize; i++) {
                    nextQuantity[this.getIndexH(i,j)] = this.advectVelocity_(i, j, velocity)

                    
                }
                
            } */
        }
        else{
            for (let i = 0; i < this.gridSize*(this.gridSize); i++) {
                if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                    nextQuantity[i] = this.advectVelocity_(i,velocity)
                }
            }
/*             for (let j = 1; j < this.gridSize; j++) {
                for (let i = 1; i < this.gridSize-1; i++) {
                    nextQuantity[this.getIndex(i,j)] = this.advectVelocity_(i, j, velocity)

                    
                }
                
            } */
        }


        
        //console.log(nextQuantity)
        return nextQuantity
    }
    advectQ(currentQuantity, fill=0){
        const nextQuantity = this.getBuffer(currentQuantity)
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                const ad = this.advectQ_(i, currentQuantity)
                nextQuantity[i] = ad <= 1e-4 ? 0 : ad

            }
            
        }

/*         for (let j = 0; j < this.gridSize; j++) {
            for (let i =0; i < this.gridSize; i++) {
                if(this.cellLabels[this.getIndex(i,j)]==this.cellLabelsEnum.fluid){
                    nextQuantity[this.getIndex(i,j)] = this.advectQ_(i, j, currentQuantity)
                }
                
                
            }
            
        } */
        return nextQuantity

    }




    advectQ_(index, quantity){
        const i = index%this.gridSize
        const j = ~~(index/this.gridSize)
        const x = i+0.5
        const y = j+0.5
        const posxMid = x - 0.5*this.dt/1000*this.billinearInterpolateVelocity(x,y,this.hVelArray)
        const posyMid = y - 0.5*this.dt/1000*this.billinearInterpolateVelocity(x,y,this.vVelArray)
        const xp = x - this.dt/1000*this.billinearInterpolateVelocity(posxMid, posyMid, this.hVelArray)
        const yp = y - this.dt/1000*this.billinearInterpolateVelocity(posxMid, posyMid, this.vVelArray)
        //console.log("xp, yp; ", [xp, yp])
        return this.billinearInterpolateQ(xp,yp, quantity)


    }

    advectVelocity_(index,velocity){
        let dx = 0
        let dy = 0
        if(velocity === this.hVelArray){
            dy=0.5
        }
        else{
            //console.log("its vvel Array")
            dx=0.5
        }
        const i = index%this.gridSize
        const j = ~~(index/(this.gridSize))

        //console.log("i, j: ",i,j)
        const x = i+dx
        const y = j+dy

        const x1 = x-this.dt/1000*this.hVelArray[i+j*(this.gridSize+1)]
        const y1 = y-this.dt/1000*this.vVelArray[i+j*this.gridSize]
        //console.log("x1, y1", [x1, y1])


        const bix = this.billinearInterpolateVelocity(x1, y1, this.hVelArray)
        const biy = this.billinearInterpolateVelocity(x1, y1, this.vVelArray)
        //console.log("bix, biy", [bix, biy])
        const x2 = x-this.dt/1000*(0.75*this.hVelArray[i+j*(this.gridSize+1)]+0.25*bix)
        const y2 = y-this.dt/1000*(0.75*this.vVelArray[i+j*this.gridSize]+0.25*biy)
        //console.log("x2, y2", [x2, y2])

        const bix2 = this.billinearInterpolateVelocity(x2, y2, this.hVelArray)
        const biy2 = this.billinearInterpolateVelocity(x2, y2, this.vVelArray)

        const xp = x - this.dt/1000*((2/9)*this.hVelArray[i+j*(this.gridSize+1)]+(1/3)*bix+(4/9)*bix2)
        const yp = y - this.dt/1000*((2/9)*this.vVelArray[i+j*this.gridSize]+(1/3)*biy+(4/9)*biy2)
        //console.log("xp, yp", [xp, yp])
        const bi = this.billinearInterpolateVelocity(xp,yp, velocity)
        //console.log("interp: ", bi)
        return bi
    }
    
    billinearInterpolateQ(x,y, currentQuantity){


        const x1 = Math.floor(x-0.5)
        const y1 = Math.floor(y-0.5)
        let xDiry1 = 0;
        let xDiry2 = 0


        xDiry1 = (x1+1+0.5-x)*currentQuantity[x1+(y1+1)*this.gridSize]+(x-(x1+0.5))*currentQuantity[x1+1+(y1+1)*this.gridSize]
        xDiry2 = (x1+1+0.5-x)*currentQuantity[x1+y1*this.gridSize]+(x-(x1+0.5))*currentQuantity[x1+1+y1*this.gridSize]
        





        return (y-(y1+0.5))*xDiry1 + (y1+1+0.5-y)*xDiry2


/*         let x1 = (x-0.5)
        let y1 = (y-0.5)
        const i = Math.floor(x1)
        const j = Math.floor(y1)
        const a = (x-i-0.5)
        const b = (y-j-0.5)
        return ((1-a)*(1-b)*this.getQuantity(i,j, 
        currentQuantity)+a*(1-b)*this.getQuantity(i+1,j, 
        currentQuantity)+(1-a)*b*this.getQuantity(i,j+1, 
        currentQuantity)+a*b*this.getQuantity(i+1,j+1, currentQuantity)) */

    }

    getQuantity(i,j,quantityArray){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : quantityArray[i+j*this.gridSize]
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
        let xDiry1 = 0;
        let xDiry2 = 0
        if(velocity===this.hVelArray){

            xDiry1 = (x1+1-x)*this.hVelArray[x1-dx + (y1-dy+1)*(this.gridSize+1)]+(x-x1)*this.hVelArray[x1-dx+1+ (y1-dy+1)*(this.gridSize+1)]
            xDiry2 = (x1+1-x)*this.hVelArray[x1-dx+(y1-dy)*(this.gridSize+1)]+(x-x1)*this.hVelArray[x1-dx+1+(y1-dy)*(this.gridSize+1)]
        }
        else{

            xDiry1 = (x1+1-x)*this.vVelArray[x1-dx+ (y1-dy+1)*this.gridSize]+(x-x1)*this.vVelArray[x1-dx+1+(y1-dy+1)*this.gridSize]
            xDiry2 = (x1+1-x)*this.vVelArray[x1-dx+(y1-dy)*this.gridSize]+(x-x1)*this.vVelArray[x1-dx+1+(y1-dy)*this.gridSize]
        }




        return (y-y1)*xDiry1 + (y1+1-y)*xDiry2
    }

    project(){
        let prevTime = Date.now()

        const p = this.PCGAlgo(this.PCGtolerance, this.preconditioner)
        //console.log("PCG Algo time: ", (Date.now()-prevTime)/1000)

        let temp = this.pressureArray
        this.pressureArray=p
        this.pressureArrayBuffer = temp

        prevTime = Date.now()
        this.pressureGradientUpdate()
        console.log("pressure update time: ", (Date.now()-prevTime)/1000)

    }

    PCGAlgo(tolerance, precon){
        let p = this.pressureArrayBuffer
        p.fill(0)
        let r = this.calculateNegativeDivergence()

        let max = Math.abs(r[0])
        for (let i = 1; i < r.length; i++) {
            const abs = Math.abs(r[i])
            if(abs>max) max=abs            
        }
        if(max==0){return p}

        let z = this.applyMIC0Precondtioner(r,precon)
        let s = this.sBuffer
        for (let i = 0; i < s.length; i++) {
            s[i] = z[i];
        }
        let sigma = 0
/*         console.log("tolerance: ", tolerance)
        console.log("preconditioner: ", precon)
        console.log("z initial: ", [...z])
        console.log("s initial: ", [...s]) */
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            sigma+=z[i]*r[i]
        }
        //console.log("sigma initial: ",sigma)
        for (let i = 0; i < this.PCGMaxIter; i++) {
            //console.log("iteration #",i)
            z =  this.applyA(s)
            //console.log("z after applyA on s: ", [...z])
            let zDots = 0
            for (let i = 0; i < this.gridSize*this.gridSize; i++) {
                zDots+=z[i]*s[i]
            }
            //console.log("z*s: ", zDots)
            const alpha = sigma/zDots
            //console.log("alpha = sigma / z*s ", alpha)
            for (let i = 0; i < this.gridSize*this.gridSize; i++) {
                p[i] += alpha*s[i]
                r[i] -= alpha*z[i]
            }
            //console.log("p+=alpha*s: ", [...p])
            //console.log("r-=alpha*z: ", [...r])
            let max = 0
            for (let i = 1; i < r.length; i++) {
                const abs = Math.abs(r[i])
                if(abs>max) max=abs            
            }
            //console.log("max negDivergence: ", abMax)

            if(max<=tolerance){
                //console.log(i)

                return p}
            //z = this.applyPrecondtioner(r, precon)
            z = this.applyMIC0Precondtioner(r,precon)
            //copyFloat64(r, z)
            //console.log("divergence hasnt reached tolerance")
            //console.log("r: ", r)
            let newSigma = 0
            for (let i = 0; i < this.gridSize*this.gridSize; i++) {
                newSigma+=z[i]*r[i]
            }
            //console.log("new sigma: ", newSigma)
            const beta = newSigma/sigma
            //console.log("beta = newSigma/sigma: ",beta)

            for (let i = 0; i < this.gridSize*this.gridSize; i++) {
                s[i] = z[i]+ beta*s[i]
                
            }
            //console.log("s=z+beta*s: ", [...s])
            sigma = newSigma



            

            
            //console.log("sigma=newSigma: ", sigma)
            //console.log("repeat.\n")
        }
        //console.log(p)
/*         console.log("divergence: ",sum(this.calculateNegativeDivergence()))
        console.log("max vvel: ", absoluteMax([...this.vVelArray]))
        console.log("max hvel: ", absoluteMax([...this.hVelArray]))
        console.log("iteration limit (",this.PCGMaxIter,") exceeded") */
        
        return p
        

    }

    check(){
        for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                if(this.Ax(i,j)!=this.AxN(i+1,j) ||this.Ay(i,j)!=this.AyN(i,j+1) ){
                    return false
                }
                
            }
            
        }
        return true
    }


    pressureGradientUpdate(){


        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid || this.cellLabels[i-1]==this.cellLabelsEnum.fluid){
                if(this.cellLabels[i]==this.cellLabelsEnum.solid || this.cellLabels[i-1]==this.cellLabelsEnum.solid){
                    this.hVelArray[i%this.gridSize + (~~(i/this.gridSize))*(this.gridSize+1)] = 0 // solid velocity
                }
                else{
                    this.hVelArray[i%this.gridSize + (~~(i/this.gridSize))*(this.gridSize+1)] -= this.dt/1000*(this.pressureArray[i]-this.pressureArray[i-1])/this.airDensity
                }
            }
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid || this.cellLabels[i-this.gridSize]==this.cellLabelsEnum.fluid){
                if(this.cellLabels[i]==this.cellLabelsEnum.solid || this.cellLabels[i-this.gridSize]==this.cellLabelsEnum.solid){
                    this.vVelArray[i] = 0 // solid velocity
                }
                else{
                    this.vVelArray[i] -= this.dt/1000*(this.pressureArray[i]-this.pressureArray[i-this.gridSize])/this.airDensity

                }
            }
            
        }
            
        


/*         for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                if(this.cellLabels[i+j*this.gridSize]==this.cellLabelsEnum.fluid || this.cellLabels[this.getIndex(i-1,j)]==this.cellLabelsEnum.fluid){
                    if(this.cellLabels[i+j*this.gridSize]==this.cellLabelsEnum.solid || this.cellLabels[this.getIndex(i-1,j)]==this.cellLabelsEnum.solid){
                        this.hVelArray[this.getIndexH(i,j)] = 0 // solid velocity
                    }
                    else{

                        this.hVelArray[this.getIndexH(i,j)] -= this.dt/1000*(this.getQuantity(i,j,this.pressureArray)-this.getQuantity(i-1,j, this.pressureArray))/this.calcFluidDensity(i,j)

                    }
                }

                if(this.cellLabels[i+j*this.gridSize]==this.cellLabelsEnum.fluid || this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.fluid){
                    if(this.cellLabels[i+j*this.gridSize]==this.cellLabelsEnum.solid || this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.solid){
                        this.vVelArray[i+j*this.gridSize] = 0 // solid velocity
                    }
                    else{
                        this.vVelArray[i+j*this.gridSize] -= this.dt/1000*(this.getQuantity(i,j,this.pressureArray)-this.getQuantity(i,j-1, this.pressureArray))/this.calcFluidDensity(i,j)

                    }
                }
                
            }
            
        } */
    }

    calculateNegativeDivergence(){
        const nDiv = this.negativeDivergenceBuffer
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                nDiv[i] = -(this.hVelArray[(i%this.gridSize+1)+(~~(i/this.gridSize))*(this.gridSize+1)]-this.hVelArray[i%this.gridSize+(~~(i/this.gridSize))*(this.gridSize+1)]
                    +this.vVelArray[i+this.gridSize]-this.vVelArray[i])
            }
        }
        return nDiv
    }

    setupAMatrix(){
        for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                if(this.cellLabels[i+j*this.gridSize]==this.cellLabelsEnum.fluid){
                    if(this.cellLabels[this.getIndex(i-1,j)]==this.cellLabelsEnum.fluid){
                        this.AdiagArray[i+j*this.gridSize]+=1
                    }
                    if(this.cellLabels[this.getIndex(i+1,j)]==this.cellLabelsEnum.fluid){
                        this.AdiagArray[i+j*this.gridSize]+=1
                        this.AxArray[i+j*this.gridSize]-=1
                    }
                    else if(this.cellLabels[this.getIndex(i+1,j)]==this.cellLabelsEnum.air){
                        this.AdiagArray[i+j*this.gridSize]+=1
                    }
                    if(this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.fluid){
                        this.AdiagArray[i+j*this.gridSize]+=1
                    }
                    if(this.cellLabels[this.getIndex(i,j+1)]==this.cellLabelsEnum.fluid){
                        this.AdiagArray[i+j*this.gridSize]+=1
                        this.AyArray[i+j*this.gridSize]-=1
                    }
                    else if(this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.air){
                        this.AdiagArray[i+j*this.gridSize]+=1
                    }
                }

                
            }
            
        }
    }


    forwardSubstitution(r, precon){
        const q = this.forwardSubstitutionBuffer
        //console.log("forward substitution: ")
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
/*                 console.log("cell index: ",i)
                console.log("r[i]: ",r[i])
                console.log("left neighbour: ",this.AxArray[i-1])
                console.log("left value: ",q[i-1])
                console.log("top neighbour: ",this.AyArray[i-this.gridSize])
                console.log("top value: ",q[i-this.gridSize]) */
                q[i] = ( r[i] - ( this.AxArray[i-1]*q[i-1]) - (this.AyArray[i-this.gridSize]*q[i-this.gridSize])) * precon[i]
/*                 console.log("( r[i] - Ax[i-1]*q[i-1]-Ay[i-gridSize]*q[i-gridSize] )*precon[i] = ")
                console.log("( ",r[i]," - ",this.AxArray[i-1],"*",q[i-1],"-",this.AyArray[i-this.gridSize],"*",q[i-this.gridSize],")","*",precon[i] ," =", q[i] )
 */                
            }
        }
            
        return q
    }
    backwardsSubstitution(q, precon){
        const p = this.backwardSubstitutionBuffer
        //console.log("backwards substitution")
        for (let i = this.gridSize*this.gridSize-1; i >= 0; i--) {

            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
/*                 console.log("backwards sub cell index: ",i)
                console.log("q[i]: ",q[i])
                console.log("right neighbour: ",this.AxArray[i])
                console.log("right value: ",p[i+1])
                console.log("bottom neighbour: ",this.AyArray[i])
                console.log("bottom value: ",p[i+this.gridSize]) */
                p[i] = (q[i] - ( this.AxArray[i]*p[i+1]) - (this.AyArray[i]*p[i+this.gridSize]))*precon[i]
/*                 console.log("( q[i] - Ax[i]*p[i+1]-Ay[i]*p[i+gridSize] )*precon[i] = ")
                console.log("( ",q[i]," - ",this.AxArray[i],"*",p[i+1],"-",this.AyArray[i],"*",p[i+this.gridSize],")","*",precon[i] ," = ", p[i] )
 */
            }
        }
        
        return p
    }

    calculateJacobiPreconditioner(tuningConstant, safetyConstant){

        const invD = this.preconditioner;
        for (let i = 0; i < this.gridSize * this.gridSize; i++) {
            if (this.cellLabels[i] === this.cellLabelsEnum.fluid) {
                // A_diag[i] is the number of fluid neighbors (2, 3, or 4)
                let d = this.AdiagArray[i];
                
                // Safety: Never divide by zero
                invD[i] = (d > 0) ? 1.0 / d : 0;
            } else {
                invD[i] = 0;
            }
        }
    }
    calculateMIC0Preconditioner(tuningConstant, safetyConstant){
       const E = this.preconditioner
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                let e = this.AdiagArray[i] 
                    - this.AxArray[i-1]*E[i-1]*this.AxArray[i-1]*E[i-1]
                    - this.AyArray[i-this.gridSize]*E[i-this.gridSize]*this.AyArray[i-this.gridSize]*E[i-this.gridSize]
                    -tuningConstant*(this.AxArray[i-1]*this.AyArray[i-1]*E[i-1]*E[i-1]
                    + this.AyArray[i-this.gridSize]*this.AxArray[i-this.gridSize]*E[i-this.gridSize]*E[i-this.gridSize])

                e = e<safetyConstant*this.AdiagArray[i] ? this.AdiagArray[i] : e

                E[i] = 1/Math.sqrt(e)
            }

        }
        
        return E
    }

    applyJacobiPreconditioner(r,z){
        const invD = this.preconditioner;
        for (let i = 0; i < r.length; i++) {
            z[i] = r[i] * invD[i];
        }
    }

    applyMIC0Precondtioner_(residual,precon){
        const q = this.forwardSubstitution(residual, precon)
        console.log("forward pass: ", [...q])
        this.zBuffer = this.backwardsSubstitution(q, precon)
        console.log("backwards pass: ", [...this.zBuffer])
        
        return this.zBuffer
    }

    applyMIC0Precondtioner(r,precon){
        const q = this.forwardSubstitutionBuffer
        const z = this.zBuffer
        //console.log("here")
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                q[i] = ( r[i] - ( this.AxArray[i-1]*q[i-1]*precon[i-1]) - (this.AyArray[i-this.gridSize]*q[i-this.gridSize]*precon[i-this.gridSize])) * precon[i]
            }
        }
        //console.log("here2")
        
        for (let i = this.gridSize*this.gridSize-1; i >= 0 ; i--) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                z[i] = (q[i] - ( this.AxArray[i]*z[i+1]*precon[i]) - (this.AyArray[i]*z[i+this.gridSize]*precon[i]))*precon[i]

            }
            
        }
        
        return z
    }
    applyA(s){
        const z = this.zBuffer
        //console.log("Apply A")

        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                let val = this.AdiagArray[i]*s[i]
/*                 console.log("index: ",i)
                console.log("cell connections: ",this.AdiagArray[i])
                console.log("s[i]: ",s[i])
                console.log("Adiag[i]*s[i]: ",this.AdiagArray[i]*s[i]) */
                val+=this.AxArray[i]*s[i+1]
/*                     console.log("right neighbour: ",this.AxArray[i])
                console.log("right s: ",s[i+1])
                console.log("Ax[i]*s[i+1]: ",this.AxArray[i]*s[i+1]) */
            
                val+=this.AxArray[i-1]*s[i-1]
/*                     console.log("left neighbour: ",this.AxArray[i])
                console.log("left s: ",s[i-1])
                console.log("Ax[i-1]*s[i-1]: ",this.AxArray[i-1]*s[i-1]) */
            
                val += this.AyArray[i] * s[i + this.gridSize];
/*                     console.log("bottom neighbour: ",this.AyArray[i])
                console.log("bottom s: ",s[i+this.gridSize])
                console.log("Ay[i]*s[i+gridsize]: ",this.AyArray[i]*s[i+this.gridSize]) */
            
                val += this.AyArray[i - this.gridSize] * s[i - this.gridSize];
/*                     console.log("top neighbour: ",this.AyArray[i-this.gridSize])
                    console.log("bottom s: ",s[i-this.gridSize])
                    console.log("Ay[i-gridsize]*s[i-gridsize]: ",this.AyArray[i-this.gridSize]*s[i-this.gridSize])
 */         
/*                 console.log("val = ", val) */
                z[i]=val
            }
            
        }
        
        return z
    }

    E(i,j){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.EArray[i+j*this.gridSize]
    }
    Ay(i,j){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.AyArray[i+j*this.gridSize]
    }
    Sy(i,j,s){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : s[i+j*this.gridSize]
    }
    AyN(i,j){
        return i<0||j<0 ||i>=this.gridSize||j>=this.gridSize ? 0 : this.Ay(i,j-1)
    }
    SyN(i,j,s){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.Sy(i,j-1,s)
    }
    Adiag(i,j){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.AdiagArray[i+j*this.gridSize]
    }
    Sdiag(i,j,s){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : s[i+j*this.gridSize]
    }
    Ax(i,j){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.AxArray[i+j*this.gridSize]
    }
    Sx(i,j,s){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : s[i+j*this.gridSize]
    }
    AxN(i,j){
        return i<0||j<0 ||i>=this.gridSize||j>=this.gridSize ? 0 : this.Ax(i-1,j)
    }
    SxN(i,j,s){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.Sx(i-1,j,s)
    }



}