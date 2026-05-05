import Vector2D from "./Vector2D.js";
import { absoluteMax, add, dot, scalarMult } from "./solvers.js";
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
        this.pressureGradientUpdate()
        this.hVelArray = this.advectVelocity(this.hVelArray)
        this.vVelArray = this.advectVelocity(this.vVelArray)
        //this.pressureArray = this.advectQ(this.pressureArray)
        //this.redDyeArray = this.advectQ(this.redDyeArray)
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
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.quantityArray[i+j*this.gridSize]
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


    PCGAlgo(tolerance){
        let p = new Float64Array(this.gridSize*this.gridSize)
        let r = new Float64Array(this.gridSize*this.gridSize)
        let z = this.applyPrecondtioner(this.bArray, this.calculatePreconditioner(0.97,0.25))
        const s = [...z]
        let sigma = dot(z,r)
        const maxIter = 200
        for (let i = 0; i < maxIter; i++) {
            z =  this.applyA(s)
            const alpha = sigma/dot(z,s)
            p = add(p, scalarMult(alpha, s))
            r = add(p, scalarMult(-alpha, z))
            if(absoluteMax(r)<=tolerance){return p}
            z = this.applyPrecondtioner(r)
            const newSigma = dot(z,r)
            const beta = newSigma/sigma
            s = add(z, scalarMult(beta, s))
            sigma = newSigma
        }
        

    }



    pressureGradientUpdate(){
        for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                if(this.cellLabels[this.getIndex(i,j)]==this.cellLabelsEnum.fluid || this.cellLabels[this.getIndex(i-1,j)]==this.cellLabelsEnum.fluid){
                    if(this.cellLabels[this.getIndex(i,j)]==this.cellLabelsEnum.solid || this.cellLabels[this.getIndex(i-1,j)]==this.cellLabelsEnum.solid){
                        this.hVelArray[this.getIndex(i,j)] = 0 // solid velocity
                    }
                    else{
                        this.hVelArray[this.getIndex(i,j)] -= this.dt/1000*(this.getQuantity(i,j,this.pressureArray)-this.getQuantity(i-1,j, this.pressureArray))

                    }
                }

                if(this.cellLabels[this.getIndex(i,j)]==this.cellLabelsEnum.fluid || this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.fluid){
                    if(this.cellLabels[this.getIndex(i,j)]==this.cellLabelsEnum.solid || this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.solid){
                        this.vVelArray[this.getIndex(i,j)] = 0 // solid velocity
                    }
                    else{
                        this.vVelArray[this.getIndex(i,j)] -= this.dt/1000*(this.getQuantity(i,j,this.pressureArray)-this.getQuantity(i,j-1, this.pressureArray))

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
                    console.log("right: ", this.getQuantity(i+1,j,this.hVelArray))
                    console.log("left: ", this.getQuantity(i+1,j,this.hVelArray))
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
                if(this.cellLabels[this.getIndex(i-1,j)]==this.cellLabelsEnum.fluid){
                    this.Adiag(i,j)+=this.dt/1000
                }
                if(this.cellLabels[this.getIndex(i-1,j)]==this.cellLabelsEnum.fluid){
                    this.Adiag(i,j)+=this.dt/1000
                    this.Ax(i,j)-=this.dt/1000
                }
                else if(this.cellLabels[this.getIndex(i+1,j)]==this.cellLabelsEnum.air){
                    this.Adiag(i,j)+=this.dt/1000
                }
                if(this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.fluid){
                    this.Adiag(i,j)+=this.dt/1000
                }
                if(this.cellLabels[this.getIndex(i,j+1)]==this.cellLabelsEnum.fluid){
                    this.Adiag(i,j)+=this.dt/1000
                    this.Ay(i,j)-=this.dt/1000
                }
                else if(this.cellLabels[this.getIndex(i,j-1)]==this.cellLabelsEnum.air){
                    this.Adiag(i,j)+=this.dt/1000
                }
                
            }
            
        }
    }


    forwardSubstitution(r, precon){
        const q = new Float64Array(E.length)
        for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                q[this.getIndex(i,j)] = ( this.getQuantity(i,j,r) - (this.Ax(i-1, j)*this.getQuantity(i-1,j,q) ) - (this.Ay(i,j-1)*this.getQuantity(i,j-1,q))) * this.getQuantity(i,j,precon)
            }
            
        }
        return q
    }
    backwardsSubstitution(q, precon){
        const p = new Float64Array(E.length)
        for (let j = this.gridSize; j >= 0; j--) {
            for (let i = this.gridSize; i >= 0; i--) {
                p[this.getIndex(i,j)] = (this.getQuantity(i,j,q) - (AxN(i+1, j, AX)*this.getQuantity(i+1,j,p)) - (AyN(i,j+1, AY)*this.getQuantity(i,j+1,p)))*this.getQuantity(i,j,precon)
            }
        }
        return p
    }

    calculatePreconditioner(tuningConstant, safetyConstant){
        const eArr = new Float64Array(Ad.length)
        for (let j = 0; j < Math.sqrt(Ad.length); j++) {
            for (let i = 0; i < Math.sqrt(Ad.length); i++) {
            
                const fract1 = Ax(i-1,j)*E(i-1,j)
                const fract2 = Ay(i,j-1)*E(i, j-1)
                const E1 = E(i-1,j)
                const E2 = E(i, j-1)
                let e = Adiag(i,j) 
                    - fract1*fract1
                    - fract2*fract2
                    +tuningConstant*(- Ax(i-1,j)*Ay(i-1, j)*(E1*E1)
                    - Ay(i,j-1)*Ax(i,j-1)*(E2*E2)
                    )

                if(e<safetyConstant*Adiag(i,j)){
                    e = Adiag(i,j)
                }
                eArr[this.getIndex(i,j)] = 1/Math.sqrt(e)
            }
        }
        return eArr
    }

    applyPrecondtioner(residual,){
        const q = this.forwardSubstitution(residual, precon)
        const z = this.backwardsSubstitution(q, precon)
        return z
    }

    applyA(s){
        const z = new Float64Array(this.gridSize*this.gridSize)
        for (let j = 0; j < this.gridSize; j++) {
            for (let i = 0; i < this.gridSize; i++) {
                z[this.getIndex(i,j)] = this.Adiag(i,j)*this.Sdiag(i,j,s)
                    +this.Ax(i,j)*this.Sx(i,j,s)
                    +this.AxN(i,j)*this.SxN(i,j,s)
                    +this.Ay(i,j)*this.Sy(i,j,s)
                    +this.AyN(i,j)*this.SyN(i,j,s)
                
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
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.s[i+j*this.gridSize]
    }
    AyN(i,j){
        return i<0||j<0 ||i>=this.gridSize||j>=this.gridSize ? 0 : Ay(i,j-1)
    }
    SyN(i,j,s){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : Sy(i,j-1)
    }
    Adiag(i,j){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.AdiagArray[i+j*this.gridSize]
    }
    Sdiag(i,j,s){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.s[i+j*this.gridSize]
    }
    Ax(i,j){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.AxArray[i+j*this.gridSize]
    }
    Sx(i,j,s){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : this.s[i+j*this.gridSize]
    }
    AxN(i,j){
        return i<0||j<0 ||i>=this.gridSize||j>=this.gridSize ? 0 : Ax(i-1,j)
    }
    SxN(i,j,s){
        return i<0||j<0 || i>=this.gridSize || j>=this.gridSize ? 0 : Sx(i-1,j)
    }



}