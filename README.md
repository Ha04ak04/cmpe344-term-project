# cmpe344-term-project

## Live project

Open the deployed SmartCity application here: **https://cmpe344-term-project.onrender.com/**

## SmartCity deployment

Create a MySQL database with the [Railway MySQL template](https://docs.railway.com/databases/mysql). When the API is hosted on Render, use the external connection URL provided by Railway. Set it in the server environment as `DATABASE_URL`. Run the [database setup and employee provisioning commands](backend/README.md#local-setup) against that database.

Deploy the [Render Blueprint](render.yaml) from the GitHub repository. It builds the React app in database mode and serves it alongside the Node API and project assistant. Set `DATABASE_URL` in the Render service's environment. Render supplies the port and checks `/api/ready` before sending traffic.

Citizens can register on the public sign-in page. Employees create worker and employee accounts from the management workspace. Start with a separate test database and sample records when verifying the deployment.
