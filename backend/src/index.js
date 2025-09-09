import express from "express";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import jwt from "jsonwebtoken"; // Import jwt
import { typeDefs, resolvers } from "./graphql/schema.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// A helper function to extract and verify the JWT
const getUserFromToken = (token) => {
  if (!token) return null;

  // Handles 'Bearer ' prefix
  const tokenWithoutBearer = token.replace('Bearer ', '');
  
  try {
    // Verify the token using the secret from your .env file
    const decoded = jwt.verify(tokenWithoutBearer, process.env.JWT_SECRET);
    return decoded;
  } catch (err) {
    console.error("JWT verification failed:", err.message);
    return null;
  }
};

const server = new ApolloServer({ typeDefs, resolvers });

const startServer = async () => {
  await server.start();

  app.use(
    "/graphql",
    cors(),
    express.json(),
    expressMiddleware(server, {
      context: async ({ req }) => {
        // Get the authorization header from the request
        const token = req.headers.authorization || '';

        // Verify the token and get the user object
        const user = getUserFromToken(token);

        // This object is what gets passed as the 'context' to your resolvers
        return { user };
      },
    })
  );

  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log("MongoDB connected");
    app.listen(PORT, () => {
      console.log(`Server ready at http://localhost:${PORT}/graphql`);
    });
  } catch (err) {
    console.error("Mongodb error:", err);
  }
};

startServer();