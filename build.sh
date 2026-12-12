node --check ride.js || exit 1
cat index ride.js > test.html; echo '</script></body></html>' >> test.html
