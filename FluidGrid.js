import Vector2D from "./Vector2D.js";
import { absoluteMax, add, dot, scalarMult, subtractAverage, sum } from "./solvers.js";
import { loadConfig } from "./util.js";

export default class FluidGrid{
    animationFrameHandle

    dx = 30
    gridSize;
    g = 9.81 // m/s
    dt = 10; // ms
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
    

    cellLabelsEnum = {
        "solid":0,
        "fluid":1,
        "air":2
    }

    constructor(gridSize){
        this.gridSize = gridSize
        this.redDyeArray = new Float64Array(gridSize*gridSize)
        this.pressureArray = new Float64Array(gridSize*gridSize)
        this.hVelArray = new Float64Array(gridSize*(gridSize+1))
        this.vVelArray = new Float64Array(gridSize*(gridSize+1))

        


        this.cellLabels = new Int8Array(gridSize*gridSize)
        for (let j = 0; j < gridSize; j++) {
            for (let i = 0; i < gridSize; i++) {
                if(i==0 || i==gridSize-1 || j==0 ||j==gridSize-1){
                    this.cellLabels[this.getIndex(i,j)] = 0
                }
                else{
                    this.cellLabels[this.getIndex(i,j)] = 1
                }
            
            }
            
        }


        this.bArray = new Float64Array(gridSize*gridSize)
        this.AdiagArray = new Float64Array(gridSize*gridSize)
        this.AxArray = new Float64Array(gridSize*gridSize)
        this.AyArray = new Float64Array(gridSize*gridSize)
        this.EArray = new Float64Array(gridSize*gridSize)
        this.setupAMatrix()
        console.log(this.check())
        console.log(this.AxArray)
        console.log(this.AdiagArray)
        console.log(this.AyArray)

        this.AdiagArray[this.gridSize+1] += 1
        this.AdiagArray[2*this.gridSize-2] += 1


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
        
        this.hVelArray = this.advectVelocity(this.hVelArray)
        this.vVelArray = this.advectVelocity(this.vVelArray)
        this.project()
        //this.pressureArray = this.advectQ(this.pressureArray)
        this.redDyeArray = this.advectQ(this.redDyeArray)
        //console.log(this.pressureArray)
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
    getValue(i,j,arr){
        return i<0||j<0||i>=this.gridSize||j>=this.gridSize ? -1 : arr[i+j*this.gridSize]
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

        const xDiry1 = (x1+1-x)*this.getQuantity(x1-dx,y1-dy+1,velocity)+(x-x1)*this.getQuantity(x1-dx+1,y1-dy+1,velocity)
        const xDiry2 = (x1+1-x)*this.getQuantity(x1-dx,y1-dy,velocity)+(x-x1)*this.getQuantity(x1-dx+1,y1-dy,velocity)


        //console.log( "vel: ", (y1+1-y)*xDiry1 + (y-y1)*xDiry2)
        return [((y-y1)*xDiry1 + (y1+1-y)*xDiry2), [[x1,y1],[x1+1, y1], [x1, y1+1], [x1+1,y1+1]]]
    }

    project(){
        const precon = this.calculatePreconditioner(0.97, 0.25)
        const p = this.PCGAlgo(0.001, precon)
        this.pressureArray=p
        this.pressureGradientUpdate()
    }

    PCGAlgo(tolerance, precon){
        let p = new Float64Array(this.gridSize*this.gridSize)
        let r = this.calculateNegativeDivergence()
        console.log("sum of negative divergnce: ",sum(r))
        if(absoluteMax(r)==0){return p}
        let z = this.applyPrecondtioner(r, precon)
        let s = [...z]
        let sigma = dot(z,r)
        const maxIter = 20
        for (let i = 0; i < maxIter; i++) {
            z =  this.applyA(s)
            console.log("z: ",z)
            const alpha = sigma/dot(z,s)
            console.log("alpha: ",alpha)
            p = add(p, scalarMult(alpha, s))
            r = add(r, scalarMult(-alpha, z))
            const abMax = absoluteMax(r)
            console.log("abMax: ",abMax)
            if(abMax<=tolerance){return p}
            z = this.applyPrecondtioner(r, precon)
            const newSigma = dot(z,r)
            const beta = newSigma/sigma
            console.log("new sig: ", newSigma)
            console.log("old sig: ", sigma)
            console.log("beta: ",beta)
            s = add(z, scalarMult(beta, s))
            sigma = newSigma
        }
        //console.log(p)
        console.log("iteration limit (",maxIter,") exceeded")
        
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
        for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                if(this.cellLabels[this.getIndex(i,j)]==this.cellLabelsEnum.fluid || this.cellLabels[this.getIndex(i-1,j)]==this.cellLabelsEnum.fluid){
                    if(this.cellLabels[this.getIndex(i,j)]==this.cellLabelsEnum.solid || this.cellLabels[this.getIndex(i-1,j)]==this.cellLabelsEnum.solid){
                        this.hVelArray[this.getIndex(i,j)] = 0 // solid velocity
                    }
                    else{
                        this.hVelArray[this.getIndex(i,j)] -= this.dt/100*(this.getQuantity(i,j,this.pressureArray)-this.getQuantity(i-1,j, this.pressureArray))

                    }
                }

                if(this.cellLabels[this.getIndex(i,j)]==this.cellLabelsEnum.fluid || this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.fluid){
                    if(this.cellLabels[this.getIndex(i,j)]==this.cellLabelsEnum.solid || this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.solid){
                        this.vVelArray[this.getIndex(i,j)] = 0 // solid velocity
                    }
                    else{
                        this.vVelArray[this.getIndex(i,j)] -= this.dt/100*(this.getQuantity(i,j,this.pressureArray)-this.getQuantity(i,j-1, this.pressureArray))

                    }
                }
                
            }
            
        }
    }

    calculateNegativeDivergence(){
        const b = new Float64Array(this.gridSize*this.gridSize)
        for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                if(this.cellLabels[this.getIndex(i,j)]==this.cellLabelsEnum.fluid){
                    b[this.getIndex(i,j)] = -(this.getQuantity(i+1,j,this.hVelArray)-this.getQuantity(i,j,this.hVelArray)
                        +this.getQuantity(i,j+1, this.vVelArray)-this.getQuantity(i,j,this.vVelArray))
                }
            }
            
        }
        return b
    }

    setupAMatrix(){
        for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                if(this.cellLabels[this.getIndex(i,j)]==this.cellLabelsEnum.fluid){
                    if(this.cellLabels[this.getIndex(i-1,j)]==this.cellLabelsEnum.fluid){
                        this.AdiagArray[this.getIndex(i,j)]+=1
                    }
                    if(this.cellLabels[this.getIndex(i+1,j)]==this.cellLabelsEnum.fluid){
                        this.AdiagArray[this.getIndex(i,j)]+=1
                        this.AxArray[this.getIndex(i,j)]-=1
                    }
                    else if(this.cellLabels[this.getIndex(i+1,j)]==this.cellLabelsEnum.air){
                        this.AdiagArray[this.getIndex(i,j)]+=1
                    }
                    if(this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.fluid){
                        this.AdiagArray[this.getIndex(i,j)]+=1
                    }
                    if(this.cellLabels[this.getIndex(i,j+1)]==this.cellLabelsEnum.fluid){
                        this.AdiagArray[this.getIndex(i,j)]+=1
                        this.AyArray[this.getIndex(i,j)]-=1
                    }
                    else if(this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.air){
                        this.AdiagArray[this.getIndex(i,j)]+=1
                    }
                }

                
            }
            
        }
    }


    forwardSubstitution(r, precon){
        const q = new Float64Array(precon.length)
        for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                q[this.getIndex(i,j)] = ( this.getQuantity(i,j,r) - (this.Ax(i-1, j)*this.getQuantity(i-1,j,q) ) - (this.Ay(i,j-1)*this.getQuantity(i,j-1,q))) * this.getQuantity(i,j,precon)
            }
            
        }
        return q
    }
    backwardsSubstitution(q, precon){
        const p = new Float64Array(precon.length)
        for (let j = this.gridSize-1; j >= 0; j--) {
            for (let i = this.gridSize-1; i >= 0; i--) {
                p[this.getIndex(i,j)] = (this.getQuantity(i,j,q) - (this.AxN(i+1, j)*this.getQuantity(i+1,j,p)) - (this.AyN(i,j+1)*this.getQuantity(i,j+1,p)))*this.getQuantity(i,j,precon)
            }
        }
        return p
    }

    calculatePreconditioner(tuningConstant, safetyConstant){
        const eArr = new Float64Array(this.gridSize*this.gridSize)
        for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                if(this.getQuantity(i,j, this.cellLabels)==this.cellLabelsEnum.fluid){
                    const fract1 = this.Ax(i-1,j) * this.E(i-1,j)
                    const fract2 = this.Ay(i,j-1)*this.E(i, j-1)
                    const E1 = this.E(i-1,j)
                    const E2 = this.E(i, j-1)
                    let e = this.Adiag(i,j) 
                        - fract1*fract1
                        - fract2*fract2
                        -tuningConstant*(this.Ax(i-1,j)*this.Ay(i-1, j)*(E1*E1)
                        + this.Ay(i,j-1)*this.Ax(i,j-1)*(E2*E2))

                    if(e<safetyConstant*this.Adiag(i,j)){
                        e = this.Adiag(i,j)
                    }
                    eArr[this.getIndex(i,j)] = 1/Math.sqrt(e)
                }

            }
        }
        return eArr
    }

    applyPrecondtioner(residual,precon){
        const q = this.forwardSubstitution(residual, precon)
        
        const z = this.backwardsSubstitution(q, precon)
        
        return z
    }

    applyA(s){
        const z = new Float64Array(this.gridSize*this.gridSize)
        for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                const id = this.getIndex(i,j)
                let val = this.Adiag(i,j)*s[id]
                if(i<this.gridSize-1){
                    val+=this.AxArray[id]*s[id+1]
                }
                if(i>0){
                    val+=this.AxArray[id-1]*s[id-1]
                }
                if(j<this.gridSize-1){
                    val += this.AyArray[id] * s[id + this.gridSize];
                }
                if (j > 0) {
                    val += this.AyArray[id - this.gridSize] * s[id - this.gridSize];
                }  
                z[id]=val

/*                 z[this.getIndex(i,j)] = 
                    this.Adiag(i,j)*s[this.getIndex(i,j)]
                    +this.Ax(i,j)*this.Sx(i,j,s)
                    +this.AxN(i,j)*this.SxN(i,j,s)
                    +this.Ay(i,j)*this.Sy(i,j,s)
                    +this.AyN(i,j)*this.SyN(i,j,s) */
                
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