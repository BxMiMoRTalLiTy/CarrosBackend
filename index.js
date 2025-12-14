require('dotenv').config();
const express = require("express")
const app = express()
const morgan = require('morgan')
app.use(express.json())

const cors = require('cors');
app.use(cors());
app.use(express.static('dist'));

const Car = require('./models/car');

morgan.token("body", (req) => JSON.stringify(req.body));

const requestLogger = (request, response, next) => {
    console.log('Method: ',request.method);
    console.log('Path: ',request.path);
    console.log('Body: ',request.body);
    console.log('------------------------------');
    next();
}

app.use(morgan(':method :url :status :res[content-length] - :response-time ms :body'));

app.use(requestLogger)


app.get('/info', (request, response) => {
    let date = new Date();
    response.send(`<h3>Cars has info for ${Car.length} Cars</h3>
        <p>${date}</p>
        `)
})

app.get('/api/cars', (request, response) => {
    Car.find({}).then(cars => {
        response.json(cars);
    });
})

app.get('/api/cars/:id', (request, response,next) => {
    Car.findById(request.params.id)
    .then(car => {
        if(car) {
            response.json(car);
        }
        else{
            response.status(404).end();
        }
    })
    .catch(error =>next(error))
})

app.post('/api/cars', (request, response, next) => {
    const body = request.body;

    if(!body.marca) {
        return response.status(400).json({ error: 'Car branch is missing' });
    }

    if(!body.modelo){
        return response.status(400).json({ error: 'Car model is missing' });
    }

    if(!body.anio){
        return response.status(400).json({ error: 'Car year is missing' });
    }

    if(!body.precio){
        return response.status(400).json({ error: 'Car cost is missing' });
    }

    if(!body.color){
        return response.status(400).json({ error: 'Car color is missing' });
    }

    if(!body.image){
        return response.status(400).json({ error: 'Car image is missing' });
    }

    Car.findOne({ marca: body.marca, modelo: body.modelo, anio: body.anio, color: body.color })
        .then(existing => {
            if (existing) {
                return response.status(400).json({ error: 'This Cars is Existing on Data Base' });
            }

            const car = new Car({
                marca: body.marca,
                modelo: body.modelo,
                anio: body.anio,
                precio: body.precio,
                color: body.color,
                image: body.image
            });

            car
                .save()
                .then(saved => response.json(saved))
                .catch(error => next(error));
        })
        .catch(error => next(error));
});

app.delete('/api/cars/:id', (request, response, next) =>{
    Car.findByIdAndDelete(request.params.id)
    .then(result => {
        response.status(204).end();
    })
    .catch(error => next(error));
})

app.put('/api/cars/:id', (request, response, next) => {
    const { modelo, marca, anio, precio, color, image } = request.body;

    Car.findByIdAndUpdate(
        request.params.id,
        { modelo, marca, anio, precio, color, image },
        { new: true, runValidators: true, context: 'query' }
    )
    .then(updated => response.json(updated))
    .catch(error => next(error));
});

const badPath = (request, response, next) => {
    response.status(404).send({error: 'Ruta desconocida'})
}

app.use(morgan('tiny'));
app.use(badPath)

const errorHandle = (error, request, response, next) =>{
    console.log("ERROR: ",error.message);
    if(error.name === "CastError"){
        return response.status(400).send({error: 'id not found'});
    }
}

app.use(errorHandle);

const PORT = process.env.PORT;

app.listen(PORT, () =>{
    console.log(`Server Running in port ${PORT}`);
})

