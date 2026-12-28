# Replay send example — Ruby, stdlib only.
# REPLAY_API_KEY=rp_… ruby send.rb
require "net/http"
require "json"

uri = URI("https://replay.email/api/public/emails")
request = Net::HTTP::Post.new(uri)
request["Authorization"] = "Bearer #{ENV.fetch('REPLAY_API_KEY')}"
request["Content-Type"] = "application/json"
request["Idempotency-Key"] = "welcome-user-42" # safe retries for 24h
request.body = JSON.generate(
  from: "hello@yourapp.com", # domain must be verified in Replay
  to: ["user@example.com"],
  subject: "Welcome",
  text: "Your account is ready."
)

response = Net::HTTP.start(uri.hostname, uri.port, use_ssl: true) { |http| http.request(request) }
puts "#{response.code} #{response.body}" # {"id":"…","status":"sent"}
