
import { Request, Response } from "express";
import { authService } from "./auth.service.js";


const signup = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;

  
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    const userRole = role || "attendee";

    if (!["attendee", "organizer"].includes(userRole)) {
      return res.status(400).json({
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

    return res.status(201).json({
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

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // 1. Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // 2. Call service
    const result = await authService.loginUser({ email, password });

    // 3. Success response
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });

  } catch (error) {
    console.error("Login error:", error);

    // 4. Invalid credentials
    if (
      error instanceof Error &&
      error.message === "Invalid email or password"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // 5. Server error
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const authController = {
  signup,login
};
