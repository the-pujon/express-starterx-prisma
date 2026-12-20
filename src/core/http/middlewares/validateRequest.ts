import { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";
import catchAsync from "../catchAsync";

const validateRequest = (schema: ZodSchema) => {
  return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const parsed = (await schema.parseAsync({
      body: req.body,
      query: req.query,
      params: req.params,
      cookies: req.cookies,
    })) as {
      body?: Request["body"];
      query?: Request["query"];
      params?: Request["params"];
      cookies?: Request["cookies"];
    };

    if (parsed.body !== undefined) req.body = parsed.body;
    if (parsed.query !== undefined) {
      Object.assign(req.query, parsed.query);
    }
    if (parsed.params !== undefined) {
      Object.assign(req.params, parsed.params);
    }

    next();
  });
};

export default validateRequest;
