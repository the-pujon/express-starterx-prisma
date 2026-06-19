import { TErrorSources, TGenericErrorResponse } from "../interface/error";

const handleCastError = (err: { path?: string; message: string }): TGenericErrorResponse => {
  const errorSources: TErrorSources = [
    {
      path: err.path || "",
      message: err.message,
    },
  ];

  return {
    statusCode: 400,
    message: "Invalid ID",
    errorSources,
  };
};

export default handleCastError;
