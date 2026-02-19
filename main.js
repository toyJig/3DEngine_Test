

canvas = document.getElementById("canvas");
ctx = canvas.getContext("2d");

objSelector = document.getElementById("obj-selector");

canvas.width = 1000;
canvas.height = 1000;
const FPS = 60;

//PARSING FUNCTIONS ----------------------------------
//cube default
ps = [
    //front
    {x: .5, y: .5, z: -0.5},
    {x: -.5, y: .5, z: -0.5},
    {x: -.5, y: -.5, z: -0.5},
    {x: .5, y: -.5, z: -0.5},
    //back
    {x: .5, y: .5, z: .5},
    {x: -.5, y: .5, z: .5},
    {x: -.5, y: -.5, z: .5},
    {x: .5, y: -.5, z: .5},
]

fs = [
    [0,1,2], [0,2,3], //front
    [4,5,6], [4,6,7], //back
    [0,1,5], [0,5,4], //top
    [2,3,7], [2,7,6], //bottom
    [1,2,6], [1,6,5], //left
    [0,3,7], [0,7,4], //right
];

function parseOBJ(objText){
    //vertices
    var obj = {};
    var vertexMatches = objText.match(/^v( -?\d+(\.\d+)?){3}$/gm);
    if (vertexMatches){
        obj.vertices = vertexMatches.map(function(vertex){
            var vertices = vertex.split(" ");
            vertices.shift();
            return vertices;
        });
    }
    // console.log(obj.vertices);
    ps = obj.vertices.map(v => ({x: parseFloat(v[0]), y: parseFloat(v[1]), z: parseFloat(v[2])}));

    console.log(obj);
    //faces
    const faceLines = objText.match(/^f\s+.+$/gm);
    for (const line of faceLines) {
        const numbers = [...line.matchAll(/(\d+)(?=\/\d+\/\d+)/g)].map(m => m[0]);
        obj.faces = obj.faces || [];
        obj.faces.push(numbers);
    }
    fs = obj.faces.map(f => f.map(i => parseInt(i)-1)); // OBJ indices start at 1, so we subtract 1 for 0-based indexing
    console.log(fs);

    return obj;
}

objSelector.addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    try {
        const objText = await file.text(); 
        const meshData = parseOBJ(objText);
        console.log('Parsed Mesh:', meshData);
    } catch (err) {
        console.error('Error reading the file:', err);
    }
});


//DRAWING FUNCTIONS ----------------------------------
function project({x,y,z}){
    //add fov control?
    return {
        x: (x/z+1)*canvas.width/2, 
        y: (-y/z+1)*canvas.width/2
    }
}

function drawPoint({x,y}) {
    ctx.fillStyle = "lime";
    ctx.fillRect(x ,y , 1, 1);    
}

function drawFaces(){
    for (const face of fs){
        ctx.strokeStyle = "red";
        ctx.lineWidth = 5;
        ctx.beginPath();
        
        for (const point of face){
            let {x,y} = project(ps[point]);
            ctx.lineTo(x,y);
        }
        ctx.stroke();
    }
}

function translate ({x,y,z}, {dx,dy,dz}){
    return {x,y,z: z+dz};
}

function rotCamZ(degree){
    rad = degree/180*Math.PI;
    for (const point of ps){
        point.x = point.x * Math.cos(rad) - point.y * Math.sin(rad);
        point.y = point.x * Math.sin(rad) + point.y * Math.cos(rad);
    }
}
function rotCamX(degree){
    rad = degree/180*Math.PI;
    for (const point of ps){
        point.y = point.y * Math.cos(rad) - point.z * Math.sin(rad);
        point.z = point.y * Math.sin(rad) + point.z * Math.cos(rad);
    }
}
function rotCamY(degree){
    rad = degree/180*Math.PI;
    for (const point of ps){
        point.z = point.z * Math.cos(rad) - point.x * Math.sin(rad);
        point.x = point.z * Math.sin(rad) + point.x * Math.cos(rad);
    }
}
//bad rn
function translateCamera({dx,dy,dz}){
    for (const point of ps){
        point.x -= dx;
        point.y -= dy;
        point.z -= dz;
    }
    for (const face of fs){
        for (const point of face){
            point.x -= dx;
            point.y -= dy;
            point.z -= dz;
        }
    }
}

function rotY({x,y,z}, degree){
    rad = degree/180*Math.PI;
    return {
        x : x * Math.cos(rad) - z * Math.sin(rad),
        y,
        z : x * Math.sin(rad) + z * Math.cos(rad)
    }
}

function clearFrame(){
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}


let dz = 0;
let dtheta = 0;
//ANIMATE
ctx.strokeStyle = "red";
ctx.lineWidth = 1;
function animate(){
    dt = 1/FPS;
    dz += .2*dt;
    dtheta += 100*dt;
    clearFrame();
    for (const f of fs){
        ctx.beginPath();
        let i = 0;
        let firstPoint;
        for (const point of f){
            let {x,y} = project( // projected point
                translate(
                    rotY(ps[point], dtheta), 
                {dx: 0, dy: 0, dz})
            );
            if (i==0)
                firstPoint = {x,y};
            drawPoint({x,y});
            ctx.lineTo(x,y);
            i++;
        }
        ctx.lineTo(firstPoint.x, firstPoint.y);
        ctx.stroke(); // draw triangle
    }
    setTimeout(animate, 1000/FPS);
}
translateCamera({dx: 0, dy: 0, dz: 0});
setTimeout(animate, 1000/FPS);