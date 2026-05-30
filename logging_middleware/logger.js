const axios = require("axios");
const dotenv = require("dotenv");
dotenv.config();
const token = process.env.ACCESS_TOKEN;

async function Log(stack,level,pkg,message){
     try {
        const res = await axios.post("http://4.224.186.213/evaluation-service/logs", {
            stack: stack,
            level: level,
            package: pkg,
            message: message
        }, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        console.log("log sent successfully", res.data);
    } catch (err) {
        console.log("couldnt send log", err.message);
    }
}

Log("backend", "info", "handler", "testing if logger works");

module.exports = { Log };