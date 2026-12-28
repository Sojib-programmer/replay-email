// Replay send example — Go, stdlib only.
// REPLAY_API_KEY=rp_… go run send.go
package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
)

func main() {
	body, _ := json.Marshal(map[string]any{
		"from":    "hello@yourapp.com", // domain must be verified in Replay
		"to":      []string{"user@example.com"},
		"subject": "Welcome",
		"text":    "Your account is ready.",
	})
	req, _ := http.NewRequest("POST", "https://replay.email/api/public/emails", bytes.NewReader(body))
	req.Header.Set("Authorization", "Bearer "+os.Getenv("REPLAY_API_KEY"))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Idempotency-Key", "welcome-user-42") // safe retries for 24h

	res, err := http.DefaultClient.Do(req)
	if err != nil {
		panic(err)
	}
	defer res.Body.Close()
	out, _ := io.ReadAll(res.Body)
	fmt.Println(res.Status, string(out)) // {"id":"…","status":"sent"}
}
