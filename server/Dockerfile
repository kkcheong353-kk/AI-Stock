# Use Playwright's official Docker image for Cloud Run
FROM mcr.microsoft.com/playwright:v1.40.0-jammy

# Create app directory
WORKDIR /usr/src/app

# Install app dependencies
COPY package*.json ./
RUN npm install

# Copy app source
COPY . .

# Build TypeScript
RUN npm run build

# Expose port
EXPOSE 8080

# Start command
CMD [ "npm", "start" ]
