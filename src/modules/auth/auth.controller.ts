
import { Request, Response } from "express";
import { authService } from "./auth.service.js";
import { sendResponse } from "../../utlis/sendResponse.js";


const signup = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;

  
    if (!name || !email || !password) {
  
      return sendResponse(res, {
  statusCode: 400,
  success: false,
  message: "Name, email and password are required",
 
});
    }

    const userRole = role || "attendee";

    if (!["attendee", "organizer"].includes(userRole)) {
     return sendResponse(res, {
  statusCode: 400,
  success: false,
  message: "Invalid role",

});
    }


    const result = await authService.signup({
      name,
      email,
      password,
      role: userRole,
    });

    return sendResponse(res, {
  statusCode: 201,
  success: true,
  message: "User registered successfully",
  data: result,
});

  } catch (error) {
    console.error("Signup error:", error);

    if (
      error instanceof Error &&
      error.message === "EMAIL_ALREADY_EXISTS"
    ) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }
    return sendResponse(res, {
  statusCode: 500,
  success: false,
  message: "Internal Server Error",

});
  }
};

const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
     
      return sendResponse(res, {
  statusCode: 400,
  success: false,
  message: "Email and password are required",
});
    }

    const result = await authService.loginUser({ email, password });

   return  sendResponse(res, {
  statusCode: 200,
  success: true,
  message: "User created successfully",
  data: result,
});

  } catch (error) {
    console.error("Login error:", error);


    if (
      error instanceof Error &&
      error.message === "Invalid email or password"
    ) {

       return sendResponse(res, {
  statusCode: 401,
  success: true,
  message: "Invalid email or password",
});
    }

     sendResponse(res, {
  statusCode: 500,
  success: false,
  message: "Internal server error",

});
  }
};

export const authController = {
  signup,login
};
