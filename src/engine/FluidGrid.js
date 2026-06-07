import data from "./config.json" with {type: "json"}
export default class FluidGrid{
    animationFrameHandle

    gridSize;
    mult = 5
    gravityEnabled = true
    windEnabled = true
    g = 1*this.mult
    windConstant = 0*this.mult

    ambientTemp = 273 //Kelvin
    targetTemp = this.ambientTemp+800
    addTempRate = 1*this.mult
    airDensity = 1
    sootDensity = 2
    addSootRate = 0.5*this.mult
    dt; // ms

    currentPCGIterations = 0;
    currentVelocityAdvectionTime = 0
    currentSootAdvectionTime = 0
    currentPressureSolveTime = 0
    currentPressureUpdateTime = 0

    randomizeVel = true
    

    cellLabelsEnum = {
        "solid":0,
        "fluid":1,
        "air":2
    }

    constructor(gridSize){
        this.gridSize = gridSize
        this.redDyeArray
        this.blueDyeArray
        this.pressureArray
        this.hVelArray
        this.vVelArray
        this.temperatureArray
        this.sootConcentrationArray
        this.AdiagArray
        this.AxArray
        this.AyArray 
        this.preconditioner
        this.negDivergence 
        this.cellLabels 
        this.vaccumsArray

        this.redDyeArrayBuffer 
        this.blueDyeArrayBuffer 
        this.pressureArrayBuffer 
        this.hVelArrayBuffer 
        this.vVelArrayBuffer 
        this.temperatureArrayBuffer 
        this.sootConcentrationArrayBuffer 
        this.negativeDivergenceBuffer 
        this.forwardSubstitutionBuffer 
        this.backwardSubstitutionBuffer 
        this.preconditionerBuffer 
        this.applyABuffer 
        this.sBuffer 
        this.zBuffer 
        
        this.dt = data.Simulation.timestep
        this.PCGtolerance = data.Simulation.PCG.tolerance
        this.PCGMaxIter = data.Simulation.PCG.maxiterations
        this.setupSimulation(this.gridSize)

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
        this.currentVelocityAdvectionTime = (Date.now()-prevTime)/1000

        prevTime = Date.now()
        this.temperatureArray = this.advectQ(this.temperatureArray, this.ambientTemp)
        this.currentTemperatureAdvectionTime = (Date.now()-prevTime)/1000
        prevTime = Date.now()
        this.sootConcentrationArray = this.advectQ(this.sootConcentrationArray)
        this.currentSootAdvectionTime = (Date.now()-prevTime)/1000

        prevTime = Date.now()
        this.project()

        iter && this.start()
    }
    reset(){
        this.stop()

        if (this.randomizeVel) this.randomizeVelocity() 
        else{
            this.hVelArray.fill(0)
            this.vVelArray.fill(0)
        } 
        this.pressureArray.fill(0)
        this.sootConcentrationArray.fill(0)
        this.temperatureArray.fill(this.ambientTemp)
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
        }
    }
    calcFluidDensity(i){
        if(this.cellLabels[i]==this.cellLabelsEnum.fluid && this.cellLabels[i-this.gridSize]==this.cellLabelsEnum.fluid){
            const s = (this.sootConcentrationArray[i]+this.sootConcentrationArray[i-this.gridSize])*0.5
            const t = (this.temperatureArray[i]+this.temperatureArray[i-this.gridSize])*0.5
            const p = this.airDensity*(1+s*(this.sootDensity-this.airDensity)/this.airDensity -(1/this.ambientTemp)*(t-this.ambientTemp))
            //console.log(p)
            return p < this.airDensity*1e-1 ? this.airDensity : p
        } 

        return this.airDensity
    }
    calcWind(){
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid && this.cellLabels[i-1]==this.cellLabelsEnum.fluid){
                this.hVelArray[i%this.gridSize +(~~(i/this.gridSize))*(this.gridSize+1)] += this.windConstant
            }
            
        }
    }
    calcGravity(a,b){
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid && this.cellLabels[i-this.gridSize]==this.cellLabelsEnum.fluid){
                const s = (this.sootConcentrationArray[i]+this.sootConcentrationArray[i-this.gridSize])*0.5
                const t = (this.temperatureArray[i]+this.temperatureArray[i-this.gridSize])*0.5
                this.vVelArray[i]+=(a*s-b*(t-this.ambientTemp))*this.dt/1000*this.g
            }
        }
        return this.vVelArrayBuffer
    }
    addSolid(i,j){
        const index = i+j*this.gridSize
        this.cellLabels[index] = this.cellLabelsEnum.solid
        this.setupAMatrix()
        this.calculateMIC0Preconditioner(0.97, 0.25)
        this.hVelArray[i%this.gridSize+(~~(i/this.gridSize))*(this.gridSize+1)] = 0
        this.hVelArray[i%this.gridSize+1+(~~(i/this.gridSize))*(this.gridSize+1)] = 0
        this.vVelArray[index] = 0
        this.vVelArray[index+this.gridSize] = 0
        this.pressureArray[index] = 0
        this.sootConcentrationArray[index] = 0
        this.temperatureArray[index] = 0
    }
    conductHeat(k){
        this.temperatureArrayBuffer.fill(this.ambientTemp)
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                this.temperatureArrayBuffer[i-this.gridSize-1] = this.temperatureArray[i-this.gridSize-1]-k*(0)
            }
        }
    }
    addTemperature(i,j){
        this.temperatureArray[i+j*this.gridSize]+=(1-Math.exp(-this.addTempRate*this.dt/1000))*(this.targetTemp-this.temperatureArray[i+j*this.gridSize])
    }
    addSoot(i,j){
        this.sootConcentrationArray[i+j*this.gridSize]=this.sootConcentrationArray[i+j*this.gridSize]+this.addSootRate*this.dt/1000
    }
    decaySmoke(rate){
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid) {
                this.temperatureArray[i] *= this.temperatureArray[i]<=this.ambientTemp?1:Math.exp(-rate/10*this.dt/1000)
                this.sootConcentrationArray[i] *= Math.exp(-rate*this.dt/1000)
            } 
        }
    }
    advectVelocity(velocity){
        const nextQuantity = this.getBuffer(velocity)
        if(velocity===this.hVelArray){
            for (let i = 0; i < this.gridSize*(this.gridSize); i++) {
                if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                    nextQuantity[i%this.gridSize + (~~(i/this.gridSize))*(this.gridSize+1)] = this.advectVelocity_(i,velocity)
                }
            }
        }
        else{
            for (let i = 0; i < this.gridSize*(this.gridSize); i++) {
                if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                    nextQuantity[i] = this.advectVelocity_(i,velocity)
                }
            }
        }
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
        return this.billinearInterpolateQ(xp,yp, quantity)
    }
    advectVelocity_(index,velocity){
        let dx = 0
        let dy = 0
        if(velocity === this.hVelArray){
            dy=0.5
        }
        else{
            dx=0.5
        }
        const i = index%this.gridSize
        const j = ~~(index/(this.gridSize))

        const x = i+dx
        const y = j+dy

        const x1 = x-this.dt/1000*this.hVelArray[i+j*(this.gridSize+1)]
        const y1 = y-this.dt/1000*this.vVelArray[i+j*this.gridSize]

        const bix = this.billinearInterpolateVelocity(x1, y1, this.hVelArray)
        const biy = this.billinearInterpolateVelocity(x1, y1, this.vVelArray)

        const x2 = x-this.dt/1000*(0.75*this.hVelArray[i+j*(this.gridSize+1)]+0.25*bix)
        const y2 = y-this.dt/1000*(0.75*this.vVelArray[i+j*this.gridSize]+0.25*biy)

        const bix2 = this.billinearInterpolateVelocity(x2, y2, this.hVelArray)
        const biy2 = this.billinearInterpolateVelocity(x2, y2, this.vVelArray)

        const xp = x - this.dt/1000*((2/9)*this.hVelArray[i+j*(this.gridSize+1)]+(1/3)*bix+(4/9)*bix2)
        const yp = y - this.dt/1000*((2/9)*this.vVelArray[i+j*this.gridSize]+(1/3)*biy+(4/9)*biy2)

        return this.billinearInterpolateVelocity(xp,yp, velocity)
    } 
    billinearInterpolateQ(x,y, currentQuantity){
        const x1 = Math.floor(x-0.5)
        const y1 = Math.floor(y-0.5)
        let xDiry1 = 0;
        let xDiry2 = 0

        xDiry1 = (x1+1+0.5-x)*currentQuantity[x1+(y1+1)*this.gridSize]+(x-(x1+0.5))*currentQuantity[x1+1+(y1+1)*this.gridSize]
        xDiry2 = (x1+1+0.5-x)*currentQuantity[x1+y1*this.gridSize]+(x-(x1+0.5))*currentQuantity[x1+1+y1*this.gridSize]
        
        return (y-(y1+0.5))*xDiry1 + (y1+1+0.5-y)*xDiry2
    }
    billinearInterpolateVelocity(x,y,velocity){
        let dx = 0
        let dy = 0
        if(velocity === this.hVelArray){
            dy=0.5
        }
        else{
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
        this.currentPressureSolveTime = (Date.now()-prevTime)/1000
        let temp = this.pressureArray
        this.pressureArray=p
        this.pressureArrayBuffer = temp
        prevTime = Date.now()
        this.pressureGradientUpdate()
        this.currentPressureUpdateTime = (Date.now()-prevTime)/1000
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
        if(max==0){
            return p}
        let z = this.applyMIC0Precondtioner(r,precon)
        let s = this.sBuffer
        for (let i = 0; i < s.length; i++) {
            s[i] = z[i];
        }
        let sigma = 0
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            sigma+=z[i]*r[i]
        }
        for (let i = 0; i < this.PCGMaxIter; i++) {
            z =  this.applyA(s)
            let zDots = 0
            for (let i = 0; i < this.gridSize*this.gridSize; i++) {
                zDots+=z[i]*s[i]
            }
            const alpha = sigma/zDots
            for (let i = 0; i < this.gridSize*this.gridSize; i++) {
                p[i] += alpha*s[i]
                r[i] -= alpha*z[i]
            }
            let max = 0
            for (let i = 1; i < r.length; i++) {
                const abs = Math.abs(r[i])
                if(abs>max) max=abs            
            }
            if(max<=tolerance){
                this.currentPCGIterations = i
                return p}
            z = this.applyMIC0Precondtioner(r,precon)
            let newSigma = 0
            for (let i = 0; i < this.gridSize*this.gridSize; i++) {
                newSigma+=z[i]*r[i]
            }
            const beta = newSigma/sigma
            for (let i = 0; i < this.gridSize*this.gridSize; i++) {
                s[i] = z[i]+ beta*s[i]
            }
            sigma = newSigma
        }
        this.currentPCGIterations = this.PCGMaxIter
        return p
    }
    pressureGradientUpdate(){
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid || this.cellLabels[i-1]==this.cellLabelsEnum.fluid){
                if(this.cellLabels[i]==this.cellLabelsEnum.solid || this.cellLabels[i-1]==this.cellLabelsEnum.solid){
                    this.hVelArray[i%this.gridSize + (~~(i/this.gridSize))*(this.gridSize+1)] = 0 
                }
                else{
                    this.hVelArray[i%this.gridSize + (~~(i/this.gridSize))*(this.gridSize+1)] -= this.dt/1000*(this.pressureArray[i]-this.pressureArray[i-1])/this.airDensity
                }
            }
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid || this.cellLabels[i-this.gridSize]==this.cellLabelsEnum.fluid){
                if(this.cellLabels[i]==this.cellLabelsEnum.solid || this.cellLabels[i-this.gridSize]==this.cellLabelsEnum.solid){
                    this.vVelArray[i] = 0 
                }
                else{
                    this.vVelArray[i] -= this.dt/1000*(this.pressureArray[i]-this.pressureArray[i-this.gridSize])/this.airDensity
                }
            }   
        }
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
    calculateJacobiPreconditioner(tuningConstant, safetyConstant){
        const invD = this.preconditioner;
        for (let i = 0; i < this.gridSize * this.gridSize; i++) {
            if (this.cellLabels[i] === this.cellLabelsEnum.fluid) {
                let d = this.AdiagArray[i];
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
        this.zBuffer = this.backwardsSubstitution(q, precon)
        return this.zBuffer
    }
    applyMIC0Precondtioner(r,precon){
        const q = this.forwardSubstitutionBuffer
        const z = this.zBuffer
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                q[i] = ( r[i] - ( this.AxArray[i-1]*q[i-1]*precon[i-1]) - (this.AyArray[i-this.gridSize]*q[i-this.gridSize]*precon[i-this.gridSize])) * precon[i]
            }
        }        
        for (let i = this.gridSize*this.gridSize-1; i >= 0 ; i--) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                z[i] = (q[i] - ( this.AxArray[i]*z[i+1]*precon[i]) - (this.AyArray[i]*z[i+this.gridSize]*precon[i]))*precon[i]
            }
        }
        return z
    }
    applyA(s){
        const z = this.zBuffer
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                let val = this.AdiagArray[i]*s[i]
                val+=this.AxArray[i]*s[i+1]
                val+=this.AxArray[i-1]*s[i-1]
                val += this.AyArray[i] * s[i + this.gridSize];  
                val += this.AyArray[i - this.gridSize] * s[i - this.gridSize];         
                z[i]=val
            }
        }
        return z
    }



    setupSimulation(gridSize){
        if(!this.animationFrameHandle){
            this.gridSize = parseInt(gridSize)
            if(gridSize>=6) this.assignFloat64Arrays(gridSize)
            this.initiateCellLabels(gridSize)
            this.setupAMatrix()
            this.calculateMIC0Preconditioner(0.97, 0.25)
            this.randomizeVel && this.randomizeVelocity()
        }
    }
    randomizeVelocity(){
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                if(this.cellLabels[i+1]==this.cellLabelsEnum.fluid){
                    this.hVelArray[(i+1)%this.gridSize + (~~(i/this.gridSize))*(this.gridSize+1)] = 4*this.mult*(Math.random()-0.5)
                }
                if(this.cellLabels[i+this.gridSize]==this.cellLabelsEnum.fluid){
                    this.vVelArray[i+this.gridSize] = 4*this.mult*(Math.random()-0.5)
                }

            }
            
        }
    }
    assignFloat64Arrays(gridSize){
        this.redDyeArray = new Float32Array(gridSize*gridSize)
        this.blueDyeArray = new Float32Array(gridSize*gridSize)
        this.pressureArray = new Float32Array(gridSize*gridSize)
        this.hVelArray = new Float32Array(gridSize*(gridSize+1))
        this.vVelArray = new Float32Array(gridSize*(gridSize+1))
        this.temperatureArray = new Float32Array(gridSize*gridSize).fill(this.ambientTemp)
        this.sootConcentrationArray = new Float32Array(gridSize*gridSize)
        this.AdiagArray = new Float32Array(gridSize*gridSize)
        this.AxArray = new Float32Array(gridSize*gridSize)
        this.AyArray = new Float32Array(gridSize*gridSize)
        this.preconditioner = new Float32Array(gridSize*gridSize)
        this.negDivergence = new Float32Array(gridSize*gridSize)
        this.cellLabels = new Int8Array(gridSize*gridSize)
        this.vaccumsArray = new Int8Array(gridSize*gridSize)

        this.redDyeArrayBuffer = new Float32Array(gridSize*gridSize)
        this.blueDyeArrayBuffer = new Float32Array(gridSize*gridSize)
        this.pressureArrayBuffer = new Float32Array(gridSize*gridSize)
        this.hVelArrayBuffer = new Float32Array(gridSize*(gridSize+1))
        this.vVelArrayBuffer = new Float32Array(gridSize*(gridSize+1))
        this.temperatureArrayBuffer = new Float32Array(gridSize*gridSize).fill(this.ambientTemp)
        this.sootConcentrationArrayBuffer = new Float32Array(gridSize*gridSize)
        this.negativeDivergenceBuffer = new Float32Array(gridSize*gridSize)
        this.forwardSubstitutionBuffer = new Float32Array(gridSize*gridSize)
        this.backwardSubstitutionBuffer = new Float32Array(gridSize*gridSize)
        this.preconditionerBuffer = new Float32Array(gridSize*gridSize)
        this.applyABuffer = new Float32Array(gridSize*gridSize)
        this.sBuffer = new Float32Array(gridSize*gridSize)
        this.zBuffer = new Float32Array(gridSize*gridSize)
    }
    initiateCellLabels(){
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(i%this.gridSize==0 || i%this.gridSize==this.gridSize-1 || ~~(i/this.gridSize)==0 ||~~(i/this.gridSize)==this.gridSize-1 ){
                this.cellLabels[i] = 0 //Solid
            }
            else{
                this.cellLabels[i] = 1 //Fluid
            }
        }
    }
    setupAMatrix(){
        for (let i = 0; i < this.gridSize*this.gridSize; i++) {
            if(this.cellLabels[i]==this.cellLabelsEnum.fluid){
                if(this.cellLabels[i-1]==this.cellLabelsEnum.fluid){
                    this.AdiagArray[i]+=1
                }
                if(this.cellLabels[i+1]==this.cellLabelsEnum.fluid){
                    this.AdiagArray[i]+=1
                    this.AxArray[i]-=1
                }
                else if(this.cellLabels[i+1]==this.cellLabelsEnum.air){
                    this.AdiagArray[i]+=1
                }
                if(this.cellLabels[i-this.gridSize]==this.cellLabelsEnum.fluid){
                    this.AdiagArray[i]+=1
                }
                if(this.cellLabels[i+this.gridSize]==this.cellLabelsEnum.fluid){
                    this.AdiagArray[i]+=1
                    this.AyArray[i]-=1
                }
                else if(this.cellLabels[i-this.gridSize]==this.cellLabelsEnum.air){
                    this.AdiagArray[i]+=1
                }
            }
        }
    }
    setGridSize(gridSize){
        if(gridSize>=5 && gridSize<=128) this.gridSize = gridSize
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

}