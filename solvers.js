

const A = [[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16]]
function diagonal(A){
    if(A.length!=A[0].length){
        console.log("Matrix must be square to get diagonals")
        return
    }
    res = []
    for (let i = 0; i < A.length; i++) {
        res.push(new Float64Array(A.length))
        res[i][i] = A[i][i]
        
    }
    return res
}

function lowerTriangle(A){
    if(A.length!=A[0].length){
        console.log("Matrix must be square to get triangles")
        return
    }
    res = []
    for (let i = 0; i < A.length; i++) {
        res.push(new Float64Array(A.length))
        for (let j = 0; j < i; j++) {
            res[i][j] = A[i][j]            
        }
        
    }
    return res
}

function transpose(A) {
    res = []
    for (let j = 0; j < A[0].length; j++) {
        res.push(new Float64Array(A.length))
        for (let i = 0; i < A.length; i++) {
            res[j][i] = A[i][j]
        }        
    }
    return res;
}

function Ay_(i,j,arr){
    const n = i+j*Math.sqrt(arr.length)
    return i<0||j<0 || i>=Math.sqrt(arr.length) || j>=Math.sqrt(arr.lenth) ? 0 : arr[n]
}
function AyN_(i,j, arr){
    const n = i+j*Math.sqrt(arr.length)
    return i<0||j<0 ||i>=Math.sqrt(arr.length)||j>=Math.sqrt(arr.lenth) ? 0 : Ay_(i,j-1, arr)
}
function Adiag(i,j, arr){
    const n = i+j*Math.sqrt(arr.length)
    return i<0||j<0 ||i>=Math.sqrt(arr.length)||j>=Math.sqrt(arr.lenth) ? 0 : arr[n]
}
function Ax_(i,j, arr){
    const n = i+j*Math.sqrt(arr.length)
    return i<0||j<0 ||i>=Math.sqrt(arr.length)||j>=Math.sqrt(arr.lenth) ? 0 : arr[n]
}
function AxN_(i,j, arr){
    const n = i+j*Math.sqrt(arr.length)
    return i<0||j<0 ||i>=Math.sqrt(arr.length)||j>=Math.sqrt(arr.lenth) ? 0 : Ax_(i-1,j, arr)
}

function getE(i,j,E){
    const n = i+j*Math.sqrt(E.length)
    return i<0||j<0||i>=Math.sqrt(E.length)||j>=Math.sqrt(E.length) ? 1 : E[n]
}




function calculateE(Ad, Ay, Ax, tuningConstant, safetyConstant){
    const E = new Float64Array(Ad.length)
    for (let j = 0; j < Math.sqrt(Ad.length); j++) {
        for (let i = 0; i < Math.sqrt(Ad.length); i++) {
            
            const fract1 = Ax_(i-1,j, Ax)*getE(i-1,j,E)
            const fract2 = Ay_(i,j-1, Ay)*getE(i, j-1,E)
            const E1 = getE(i-1,j,E)
            const E2 = getE(i, j-1,E)
            let e = Adiag(i,j, Ad) 
                - fract1*fract1
                - fract2*fract2
                +tuningConstant*(- Ax_(i-1,j, Ax)*Ay_(i-1, j, Ay)*(E1*E1)
                - Ay_(i,j-1,Ay)*Ax_(i,j-1, Ax)*(E2*E2)
                )

            if(e<safetyConstant*Adiag(i,j,Ad)){
                e = Adiag(i,j,Ad)
            }
            E[i +j*Math.sqrt(Ad.length)] = 1/Math.sqrt(e)

            /* console.log("(",i+", "+j+")")
            console.log("t1: ", Adiag(i,j, Ad) )
            console.log("t2: ", - Math.pow(Ax_(i-1,j, Ax)/getE(i-1,j,E),2),"t2X: ",Ax_(i-1,j, Ax), "t2E: ", getE(i-1,j,E))
            console.log("t3: ", - Math.pow(Ay_(i,j-1, Ay)/getE(i, j-1,E), 2),"t3Y: ",Ay_(i,j-1, Ay), "t3E: ", getE(i,j-1,E))
            console.log("t4: ", - Ax_(i-1,j, Ax)*Ay_(i-1, j, Ay)/Math.pow(getE(i-1,j,E), 2))
            console.log("t5: ",  - Ay_(i,j-1,Ax)*Ax_(i,j-1, Ax)/Math.pow(getE(i, j-1,E),2))

            console.log("E: ", E[i +j*Math.sqrt(Ad.length)]) */


        }
        
    }
    return E
}
function forwardSubstitution(r, E, AY, AX){
    const q = new Float64Array(E.length)
    for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 3; i++) {
            q[i+j*3] = (r[i+j*3]-(Ax_(i-1, j, AX)*getE(i-1,j,q))-(Ay_(i,j-1, AY)*getE(i,j-1,q)))*E[i+j*3]
        }
        
    }
    return q

}

function backwardsSubstitution(q, E, AY,AX){
    const p = new Float64Array(E.length)
    for (let j = 2; j >= 0; j--) {
        for (let i = 2; i >= 0; i--) {
            p[i+j*3] = (q[i+j*3]-(AxN_(i+1, j, AX)*getE(i+1,j,p))-(AyN_(i,j+1, AY)*getE(i,j+1,p)))*E[i+j*3]
        }
        
    }
    return p
}

export function copyFloat64(input, output){
    for (let i = 0; i < output.length; i++) {
        output[i] = input[i];
    }
    return output
}

export function dot(v1, v2){
    if(v1.length!=v2.length){
        console.log("vectors must be same size")
        return
    }
    let sum = 0
    for (let i = 0; i < v1.length; i++) {
        sum+=v1[i]*v2[i]
        
    }
    return sum
}
export function subtractAverage(p, cells){
    let sum = 0
    let count = 0
    for (let i = 0; i < p.length; i++) {
        if(cells[i]==1){
            sum+= p[i]
            count++
        }   
    }
    const av = sum/count
    for (let i = 0; i < p.length; i++) {
        if(cells[i]==1){
            p[i] = p[i]-av 
        }
        
        
    }
    return p
}

export function scalarMult(scalar, A){
    const res = new Float64Array(A.length)
    for (let i = 0; i < A.length; i++) {
        res[i] = scalar*A[i]
    }
    return res
}

export function add(A,B){
    const res = new Float64Array(A.length)
    for (let i = 0; i < A.length; i++) {
        res[i] = A[i]+B[i]
    }
    return res
}

export function absoluteMax(r){
    let max = Math.abs(r[0])
    for (let i = 1; i < r.length; i++) {
        const abs = Math.abs(r[i])
        max = abs>max ? abs: max
        
    }
    
    return max
}

export function sum(b){
    let sum = 0
    for (let i = 0; i < b.length; i++) {
        sum += b[i];
        
    }
    return sum
}



console.log(scalarMult(4,[1,2,3,4,5]))
/* const AD = [2,3,2,3,4,3,2,3,2]
const AX = [-1,-1,0,-1,-1,0,-1,-1,0]
const AY = [-1,-1,-1,-1,-1,-1,0,0,0]
const b  = [0.1,0.2,0.1,0.2,-1.0,0.2,0.1,0.2,0.1]
//calculateE(AD, AY,AX)
const E = calculateE(AD, AY,AX, 0.97, 0.25)
const forward = forwardSubstitution(b, E, AY, AX)
const backwards = backwardsSubstitution(forward, E, AY, AX)
//console.log(diagonal(A))
//console.log(lowerTriangle(A))
//console.log(transpose([[1,2,3],[4,5,6],[7,8,9],[10,11,12]])) */

