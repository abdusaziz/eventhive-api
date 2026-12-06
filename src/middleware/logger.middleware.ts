import type { NextFunction, Request, Response } from "express";
import fs from "fs";

const logger = function (req: Request, res: Response, next: NextFunction) {
  const request_log = `\nMethod: ${req.method} | URL: ${req.url} | Time: ${Date.now()}`;
  fs.appendFile('logger.txt',request_log,(err)=>{
    // console.log(err);
  });
  next();
};
export default logger;
