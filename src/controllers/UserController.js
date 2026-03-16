import httpStatus from "http-status";
import {User} from "../models/UserModel.js";
import bcrypt, {hash} from "bcrypt";
import crypto from "crypto";
import Meeting from "../models/MeetingModel.js";

const register=async(req,res)=>{
    const {name,username,password}=req.body;
    try{
        const existingUser=await User.findOne({username});
        if(existingUser)
        {
            return res.status(httpStatus.FOUND).json({message: "User already exists."});
        }
        const hashedPass=await bcrypt.hash(password,12);
        const newUser=new User({
            name: name,
            username: username,
            password: hashedPass,
        });
        await newUser.save();
        res.status(httpStatus.CREATED).json({message: "User registered"});
    } catch (err){
        return res.json({message: "Something went wrong! Try again after sometime"});
    }
}

const login=async(req,res)=>{
    const {username,password}=req.body;
    if(!username || !password)
        return res.status(400).json({message: "Enter all details"});
    try{
        const user=await User.findOne({username});
        if(!user)
        {
            return res.status(httpStatus.NOT_FOUND).json({message:"User not found"});
        }
        const isMatch=await bcrypt.compare(password,user.password);
        if(isMatch)
        {
            let token=crypto.randomBytes(20).toString("hex");
            user.token=token;
            await user.save();
            return res.status(httpStatus.OK).json({token: token});
        }
        else{
            return res.status(httpStatus.UNAUTHORIZED).json({message: "Invalid user credentials!"})
        }
    } catch (err){
        return res.status(500).json({message: "Something went wrong! Try again after sometime"});
    }
}

const getUserHistory=async(req,res)=>{
    const {token}=req.query;
    try{
        const user=await User.findOne({token: token});
        const meetings=await Meeting.find({user_id: user.username})
        res.json(meetings);
    }
    catch(err){
        res.json({message: `Something went wrong! ${err}`});
    }
}
const addToUserHistory=async(req,res)=>{
    const {token, meeting_code}=req.body;
    try{
        const user=await User.findOne({token: token});
        const newMeeting=new Meeting({
            user_id: user.username,
            meetingCode: meeting_code,
        })
        await newMeeting.save();
        res.status(httpStatus.CREATED).json({message: "Added code to history"})
    }
    catch(e)
    {
        res.json({message: `Something went wrong! ${e}`});
    }
}
export {login, register, getUserHistory, addToUserHistory};