# LifeLink ER diagram

```mermaid
erDiagram
  USER ||--o| DONOR : "has donor profile"
  USER ||--o{ BLOOD_REQUEST : "hospital creates"
  USER ||--o{ PLACE_REVIEW : "writes"
  DONOR ||--o{ RESPONSE : "submits"
  BLOOD_REQUEST ||--o{ RESPONSE : "receives"
  USER {
    ObjectId _id PK
    string name
    string email UK
    string password_hash
    string phone
    string city
    enum role
  }
  DONOR {
    ObjectId _id PK
    ObjectId user FK
    enum bloodGroup
    date lastDonationDate
    boolean available
  }
  BLOOD_REQUEST {
    ObjectId _id PK
    ObjectId hospital FK
    string hospitalName
    enum bloodGroup
    number units
    string city
    enum urgency
    date requiredBy
    enum status
  }
  PLACE_REVIEW {
    ObjectId _id PK
    string placeId
    string placeName
    ObjectId user FK
    number rating
    string comment
  }
  RESPONSE {
    ObjectId _id PK
    ObjectId request FK
    ObjectId donor FK
    enum status
    string message
  }
```

- `User` stores account identity and role. Passwords are bcrypt hashes; refresh-token hashes are stored separately.
- `Donor.user` is a one-to-one reference to `User`.
- `BloodRequest.hospital` references the hospital account; `matchedDonors` references donor profiles.
- `Response` joins a donor to a request. A unique compound index on `{ request, donor }` prevents duplicate response records.

- `PlaceReview.user` references the member who submitted the feedback. A compound unique index on `{ placeId, user }` allows one current review per member per listed facility. Facility records themselves are discovered from OpenStreetMap and are not stored in MongoDB.
