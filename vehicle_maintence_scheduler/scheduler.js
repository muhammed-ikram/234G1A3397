const axios = require("axios")
const dotenv = require("dotenv")
dotenv.config()
const {Log} = require("../logging_middleware/logger")
const token = process.env.ACCESS_TOKEN
const BASE = "http://4.224.186.213/evaluation-service"
const headers = {
    headers: {
        Authorization: `Bearer ${token}`
    }
}
function bestTasks(tasks, maxHours) {
    let n=tasks.length
    let dp=[]
    for(let i=0; i<=n; i++){
        dp[i]=[]
        for(let j=0;j<=maxHours;j++){
            dp[i][j]=0
        }
    }
    for(let i=1;i<=n;i++){
        let dur=tasks[i-1].Duration
        let imp=tasks[i-1].Impact
        for(let j=0;j<=maxHours;j++){
            if(dur>j){
                dp[i][j]=dp[i-1][j]
            } else {
                let take=dp[i-1][j-dur]+imp
                let skip=dp[i-1][j]
                dp[i][j]=take>skip?take:skip
            }
        }
    }
    let picked=[]
    let w=maxHours
    for(let i=n;i>0;i--){
        if(dp[i][w]!=dp[i-1][w]){
            picked.push(tasks[i-1])
            w=w-tasks[i-1].Duration
        }
    }
    return {
        maxImpact:dp[n][maxHours],
        chosenTasks:picked
    }
}
async function getDepots() {
    await Log("backend","info","handler","calling depots api")
    try {
        let resp= await axios.get(BASE+"/depots",headers)
        await Log("backend", "info", "handler", "depots fetched")
        return resp.data.depots
    } catch(e) {
        await Log("backend","error","handler","depots api failed")
        throw e
    }
}
async function getVehicles() {
    await Log("backend", "info", "handler", "calling vehicles api")
    try {
        let resp = await axios.get(BASE+"/vehicles", headers)
        await Log("backend", "info", "handler", "vehicles fetched")
        return resp.data.vehicles
    } catch(e) {
        await Log("backend", "error", "handler", "vehicles api failed")
        throw e
    }
}
async function doSchedule() {
    await Log("backend", "info", "handler", "scheduler started running")
    let depots =await getDepots()
    let vehicles =await getVehicles()
    let allResults =[]
    for(let i=0; i<depots.length; i++){
        let d = depots[i]
        await Log("backend", "info", "handler", "processing depot")
        let result = bestTasks(vehicles, d.MechanicHours)
        let totalTime = 0
        for(let t of result.chosenTasks){
            totalTime += t.Duration
        }
        await Log("backend", "info", "handler", "depot scheduling done")
        let obj = {
            depotID: d.ID,
            budget: d.MechanicHours,
            totalImpact: result.maxImpact,
            hoursUsed: totalTime,
            tasks: result.chosenTasks
        }
        allResults.push(obj)
        console.log("depot:", d.ID, "| budget:", d.MechanicHours, "| impact:", result.maxImpact, "| hours used:", totalTime)
        console.log("tasks selected:")
        for(let t of result.chosenTasks){
            console.log("  taskid:", t.TaskID, "duration:", t.Duration, "impact:", t.Impact)
        }
    }
    await Log("backend", "info", "handler", "all depots done")
    console.log("finished scheduling for all depots")
    return allResults
}
doSchedule()
module.exports = {doSchedule}