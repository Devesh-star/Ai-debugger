// src/routes/auth.ts
import { Router, Request, Response } from "express";
import { Octokit } from "@octokit/rest";
import jwt from "jsonwebtoken";
import { User } from "../models";
import { logger } from "../utils/logger";

export const authRouter = Router();

function cleanStr(val: string | undefined): string {
  if (!val) return "";
  return val.replace(/["'\r\n\s]/g, "");
}

// Helper to determine accurate callback URL
function getCallbackUrl(req: Request): string {
  const envUrl = cleanStr(process.env.GITHUB_CALLBACK_URL);
  if (envUrl && !envUrl.includes("ai-debugger-backend.onrender.com")) {
    return envUrl;
  }
  const host = req.get("host");
  const protocol = req.headers["x-forwarded-proto"] || req.protocol || "https";
  return `${protocol}://${host}/api/auth/github/callback`;
}

// Step 1: redirect to GitHub
authRouter.get("/github", (req: Request, res: Response) => {
  const clientId = cleanStr(process.env.GITHUB_CLIENT_ID);
  const callbackUrl = cleanStr(getCallbackUrl(req));
  logger.info(`Initiating OAuth with client_id: ${clientId}, redirect_uri: ${callbackUrl}`);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    scope: "repo read:user user:email",
    state: Math.random().toString(36).substring(7),
  });
  res.redirect(`https://github.com/login/oauth/authorize?${params}`);
});

// Step 2: OAuth callback
authRouter.get("/github/callback", async (req: Request, res: Response) => {
  const { code } = req.query;
  const rawFrontendUrl = cleanStr(process.env.FRONTEND_URL) || "http://localhost:3000";
  const frontendUrl = rawFrontendUrl.replace(/\/+$/, "");

  if (!code) return res.redirect(`${frontendUrl}/login?error=no_code`);

  try {
    const clientId = cleanStr(process.env.GITHUB_CLIENT_ID);
    const clientSecret = cleanStr(process.env.GITHUB_CLIENT_SECRET);
    const callbackUrl = cleanStr(getCallbackUrl(req));

    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: callbackUrl,
      }),
    });

    const tokenData: any = await tokenRes.json();
    const { access_token } = tokenData;
    if (!access_token) throw new Error("No access token returned");

    const octokit = new Octokit({ auth: access_token });
    const { data: ghUser } = await octokit.rest.users.getAuthenticated();
    const { data: emails } = await octokit.rest.users.listEmailsForAuthenticatedUser();
    const primaryEmail = emails.find((e) => e.primary)?.email;

    const jwtSecret = cleanStr(process.env.JWT_SECRET) || "fallback_secret";

    // Upsert user in MongoDB
    const user = await User.findOneAndUpdate(
      { githubId: String(ghUser.id) },
      { login: ghUser.login, email: primaryEmail, avatarUrl: ghUser.avatar_url, accessToken: access_token },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const jwtToken = jwt.sign(
      { userId: user._id.toString(), login: user.login },
      jwtSecret,
      { expiresIn: "7d" }
    );

    res.redirect(`${frontendUrl}/dashboard?token=${jwtToken}`);
  } catch (error) {
    logger.error("OAuth callback error:", error);
    res.redirect(`${frontendUrl}/login?error=oauth_failed`);
  }
});

authRouter.get("/me", async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) return res.status(401).json({ error: "Unauthorized" });
  try {
    const jwtSecret = cleanStr(process.env.JWT_SECRET) || "fallback_secret";
    const payload: any = jwt.verify(authHeader.slice(7), jwtSecret);
    const user = await User.findById(payload.userId).select("-accessToken");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ id: user._id, login: user.login, email: user.email, avatarUrl: user.avatarUrl });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

authRouter.post("/logout", (_req, res) => res.json({ message: "Logged out" }));
