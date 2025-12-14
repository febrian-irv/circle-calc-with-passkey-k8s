import { Request, Response } from "express";

export const calculateCircle = async (req: Request, res: Response) => {
  try {
    const { diameter } = req.body;

    if (!diameter || isNaN(diameter) || diameter <= 0) {
      return res.status(400).json({
        error: "Invalid diameter. Please provide a positive number.",
      });
    }

    const radius = diameter / 2;
    const luas = Math.PI * radius * radius;
    const keliling = Math.PI * diameter;

    res.json({
      diameter: parseFloat(diameter),
      luas: luas.toFixed(2),
      keliling: keliling.toFixed(2),
    });
  } catch (error) {
    res.status(500).json({
      error: "An error occurred during calculation",
    });
  }
};
