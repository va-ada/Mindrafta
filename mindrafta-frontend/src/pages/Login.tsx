/*
-- The user login page.
-- CRITICAL CHANGE: The link to the signup page has been removed at the bottom
-- to align with the private-access model.
*/
import React, { useState } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiLogin } from "../api/api";
import Button from "../components/common/Button";
import './AuthForm.css';

type LoginFormInputs = { email: string; password: string; };

const Login: React.FC = () => {
  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormInputs>();
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { login } = useAuth();

  const onSubmit: SubmitHandler<LoginFormInputs> = async (data) => {
    setLoading(true);
    setApiError(null);
    try {
      // Fix: Pass email and password as separate arguments
      const response = await apiLogin(data.email, data.password);
      // Fix: Access token and user from the correct nested structure
      const loginData = response.data.data || response.data;
      login(loginData.token, loginData.user);
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      setApiError(err.response?.data?.msg || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Welcome Back!</h1>
        <p className="auth-subtitle">Log in to continue your learning journey.</p>
        <form onSubmit={handleSubmit(onSubmit)} className="auth-form">
          {apiError && <p className="error-message">{apiError}</p>}
          <div className="form-group">
            <input
              id="email"
              type="email"
              placeholder="Email Address"
              {...register("email", { required: "Email is required" })}
              className={errors.email ? 'input-error' : ''}
            />
          </div>
          <div className="form-group">
            <input
              id="password"
              type="password"
              placeholder="Password"
              {...register("password", { required: "Password is required" })}
              className={errors.password ? 'input-error' : ''}
            />
          </div>
          <Button type="submit" className="auth-button" size="large" disabled={loading}>
            {loading ? "Logging in..." : "Log In"}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default Login;