import express from "express";
import {createServer} from "node:http";
import {Server} from "socket.io";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();
import connectToSocket from "./controllers/SocketManager.js";
import userRoutes from "./routes/UsersRoutes.js";

const app=express();
const server=createServer(app);
const io = connectToSocket(server);

app.use(cors());
app.use(express.json({limit: "40kb"}));
app.use(express.urlencoded({limit: "40kb", extended: "true"}));

const PORT=process.env.PORT || 3002;
const url=process.env.MONGO_URL;

app.use("/api/v1/users",userRoutes);

app.get("/home",(req,res)=>{
    return res.json({message:"Connected!"});
})

const start = async () => {
    await mongoose.connect(url);
    console.log("Connected to mongodb");

    server.listen(PORT, () => {
        console.log(`Listening on Port ${PORT}`);
    });
};

start();