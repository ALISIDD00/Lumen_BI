import os
import sys
import datetime
import importlib.metadata
# ok
# Set API Key fallbacks so they are globally available in the microservice environment
os.environ.setdefault("GEMINI_API_KEY", "##")
os.environ.setdefault("GROQ_API_KEY", "##")

# Compatibility patch for Werkzeug 3.x with Flask 2.x
import werkzeug
if not hasattr(werkzeug, "__version__"):
    try:
        werkzeug.__version__ = importlib.metadata.version("werkzeug")
    except Exception:
        werkzeug.__version__ = "3.1.3"

import numpy as np
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score, mean_squared_error, mean_absolute_error
import joblib

app = Flask(__name__)
CORS(app)

PORT = int(os.environ.get("PORT", 8000))
NODE_BACKEND_URL = os.environ.get("NODE_BACKEND_URL", "http://localhost:5000")

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "service": "ml-microservice",
        "port": PORT,
        "timestamp": datetime.datetime.now().isoformat(),
        "geminiConfigured": bool(os.environ.get("GEMINI_API_KEY")),
        "groqConfigured": bool(os.environ.get("GROQ_API_KEY"))
    }), 200

@app.route("/predict", methods=["POST"])
def predict():
    try:
        df = None
        target_col = "sales"
        requested_model = "Linear Regression"

        # Check for direct file upload (multipart)
        if "file" in request.files:
            uploaded_file = request.files["file"]
            try:
                df = pd.read_csv(uploaded_file)
            except Exception as e:
                return jsonify({"error": f"Failed to parse uploaded CSV: {str(e)}"}), 400
            target_col = request.form.get("targetColumn", "sales")
            requested_model = request.form.get("modelType", "Linear Regression")
        else:
            # Check for JSON payload with filePath
            data = request.get_json(silent=True) or {}
            file_path = data.get("filePath")
            target_col = data.get("targetColumn", "sales")
            requested_model = data.get("modelType", "Linear Regression")

            if not file_path or not os.path.exists(file_path):
                return jsonify({"error": f"Dataset file not found at path: {file_path}"}), 400

            try:
                df = pd.read_csv(file_path)
            except Exception as e:
                return jsonify({"error": f"Failed to read CSV: {str(e)}"}), 400

        if df is None or df.empty or len(df) < 5:
            return jsonify({"error": "Dataset is too small (needs at least 5 rows)."}), 400

        # Find target column (case-insensitive match)
        target_name = None
        for col in df.columns:
            if col.strip().lower() == target_col.strip().lower():
                target_name = col
                break

        # Fallback to last numeric column if targetColumn is not found
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        if not target_name:
            if numeric_cols:
                target_name = numeric_cols[-1]
            else:
                return jsonify({"error": "No numeric column found in dataset to use as target."}), 400

        # Identify date column if present
        date_col = None
        for col in df.columns:
            if any(term in col.lower() for term in ["date", "time", "day", "timestamp"]):
                date_col = col
                break

        # Handle missing values
        df = df.ffill().bfill()
        for col in df.columns:
            if pd.api.types.is_numeric_dtype(df[col]):
                df[col] = df[col].fillna(df[col].mean())
            else:
                mode_val = df[col].mode()
                if not mode_val.empty:
                    df[col] = df[col].fillna(mode_val[0])
                else:
                    df[col] = df[col].fillna("Unknown")

        # Extract date series for response
        date_series = []
        if date_col:
            try:
                date_series = pd.to_datetime(df[date_col]).dt.strftime("%Y-%m-%d").tolist()
            except Exception:
                date_series = [f"Day {i+1}" for i in range(len(df))]
        else:
            base_date = datetime.date.today() - datetime.timedelta(days=len(df))
            date_series = [(base_date + datetime.timedelta(days=i)).strftime("%Y-%m-%d") for i in range(len(df))]

        # Separate Features & Target
        y = df[target_name].astype(float)
        X = df.drop(columns=[target_name])

        # If date column exists, extract temporal features
        if date_col and date_col in X.columns:
            try:
                dt_parsed = pd.to_datetime(X[date_col], errors="coerce")
                X["day_of_week"] = dt_parsed.dt.dayofweek.fillna(0)
                X["day_of_month"] = dt_parsed.dt.day.fillna(1)
                X["month"] = dt_parsed.dt.month.fillna(1)
                X["time_index"] = np.arange(len(df))
                X = X.drop(columns=[date_col])
            except Exception:
                X = X.drop(columns=[date_col])

        # Categorical encoding via pd.get_dummies
        X = pd.get_dummies(X, drop_first=True)
        X = X.apply(pd.to_numeric, errors="coerce").fillna(0)

        if X.shape[1] == 0:
            X["time_step"] = np.arange(len(y))

        # Train / Test Split (80 / 20)
        test_size = 0.2
        split_idx = int(len(X) * (1 - test_size))
        
        X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
        y_train, y_test = y.iloc[:split_idx], y.iloc[split_idx:]
        test_dates = date_series[split_idx:]

        if len(X_test) == 0:
            X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
            test_dates = [f"Item {i+1}" for i in range(len(y_test))]

        # Train Linear Regression & Random Forest
        lr_model = LinearRegression()
        lr_model.fit(X_train, y_train)
        lr_preds = lr_model.predict(X_test)
        
        lr_r2 = float(r2_score(y_test, lr_preds))
        lr_rmse = float(np.sqrt(mean_squared_error(y_test, lr_preds)))
        lr_mae = float(mean_absolute_error(y_test, lr_preds))

        rf_model = RandomForestRegressor(n_estimators=100, random_state=42)
        rf_model.fit(X_train, y_train)
        rf_preds = rf_model.predict(X_test)

        rf_r2 = float(r2_score(y_test, rf_preds))
        rf_rmse = float(np.sqrt(mean_squared_error(y_test, rf_preds)))
        rf_mae = float(mean_absolute_error(y_test, rf_preds))

        # Select the chosen model
        if "random forest" in requested_model.lower():
            chosen_metrics = {"r2Score": max(0.0, round(rf_r2, 4)), "rmse": round(rf_rmse, 2), "mae": round(rf_mae, 2)}
            chosen_preds = rf_preds
        else:
            chosen_metrics = {"r2Score": max(0.0, round(lr_r2, 4)), "rmse": round(lr_rmse, 2), "mae": round(lr_mae, 2)}
            chosen_preds = lr_preds

        # Construct forecastData array
        forecast_data = []
        for i in range(len(y_test)):
            forecast_data.append({
                "date": test_dates[i] if i < len(test_dates) else f"Step {i+1}",
                "actual": round(float(y_test.iloc[i]), 2),
                "predicted": round(float(chosen_preds[i]), 2)
            })

        # Save model checkpoint using joblib
        os.makedirs("models_cache", exist_ok=True)
        joblib.dump(rf_model if "random forest" in requested_model.lower() else lr_model, "models_cache/latest_model.joblib")

        return jsonify({
            "status": "success",
            "modelType": requested_model,
            "modelUsed": requested_model,
            "targetColumn": target_name,
            "metrics": chosen_metrics,
            "evaluationMetrics": chosen_metrics,
            "allModelsMetrics": {
                "linearRegression": {"r2Score": round(lr_r2, 4), "rmse": round(lr_rmse, 2), "mae": round(lr_mae, 2)},
                "randomForest": {"r2Score": round(rf_r2, 4), "rmse": round(rf_rmse, 2), "mae": round(rf_mae, 2)},
            },
            "forecastData": forecast_data,
            "datasetSummary": {
                "totalRecords": len(df),
                "trainRecords": len(X_train),
                "testRecords": len(X_test),
                "featuresCount": X.shape[1]
            }
        }), 200

    except Exception as e:
        return jsonify({"error": f"ML processing error: {str(e)}"}), 500

if __name__ == "__main__":
    print(f"[ML SERVICE] Python ML Microservice starting on port {PORT}...")
    app.run(host="0.0.0.0", port=PORT, debug=False)
