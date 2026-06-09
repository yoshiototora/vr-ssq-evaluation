from flask import Flask, request, jsonify, send_from_directory
import os
import pandas as pd

# Get absolute path to the directory containing this file (project_root/api/)
api_dir = os.path.dirname(os.path.abspath(__file__))
# Locate the public folder relative to this directory (project_root/public/)
public_dir = os.path.abspath(os.path.join(api_dir, '..', 'public'))

app = Flask(__name__, static_folder=public_dir, static_url_path='')

# Serve index.html as the home page
@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

# Save endpoint
@app.route('/api/save', methods=['POST'])
def save_results():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"status": "error", "message": "No JSON data received"}), 400

        subject_id = data.get("Subject_ID")
        if not subject_id:
            return jsonify({"status": "error", "message": "Subject_ID is required"}), 400

        # Check for Supabase configuration
        supabase_url = os.environ.get("SUPABASE_URL")
        supabase_key = os.environ.get("SUPABASE_KEY")

        if supabase_url and supabase_key:
            # --- Scenario B: Vercel / Production with Supabase ---
            try:
                from supabase import create_client
                supabase_client = create_client(supabase_url, supabase_key)
                
                # Insert data directly into the 'ssq_results' table
                response = supabase_client.table("ssq_results").insert(data).execute()
                
                return jsonify({
                    "status": "success",
                    "destination": "supabase",
                    "message": "Data successfully saved to Supabase database"
                }), 200
            except Exception as e:
                print(f"Supabase insertion failed: {str(e)}")
                return jsonify({
                    "status": "error",
                    "message": f"Failed to save to Supabase: {str(e)}"
                }), 500
        else:
            # --- Scenario A: Local Execution ---
            filename = "ssq_results.csv"
            
            # Reconstruct ordered columns: Subject_ID, Date, and all questions for phases 1, 3, 5, 7
            ordered_cols = ["Subject_ID", "Date"]
            for phase in [1, 3, 5, 7]:
                for q in range(1, 17):
                    ordered_cols.append(f"Phase_{phase}_{q}")

            # Create standard Pandas dataframe row
            df_row = {}
            for col in ordered_cols:
                df_row[col] = data.get(col, "")

            df = pd.DataFrame([df_row])
            df = df[ordered_cols] # Ensure exact column order

            # Append to file
            if not os.path.isfile(filename):
                df.to_csv(filename, index=False, encoding='utf-8-sig')
            else:
                df.to_csv(filename, mode='a', header=False, index=False, encoding='utf-8-sig')

            return jsonify({
                "status": "success",
                "destination": "local_csv",
                "message": "Data successfully appended to local ssq_results.csv"
            }), 200

    except Exception as e:
        print(f"Save endpoint error: {str(e)}")
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == '__main__':
    # Local fallback execution
    app.run(host='0.0.0.0', port=8501, debug=True)
