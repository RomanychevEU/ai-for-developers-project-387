import "@typespec/http";
import "@typespec/openapi3";

using TypeSpec.Http;

@service(#{title: "Календарь звонков"})
namespace Calendar;

union Duration {
  15,
  30,
  45,
  60,
  90,
}

@doc("Пробелы по краям названия и описания удаляются перед проверкой длины.")
model MeetingTypeInput {
  @minLength(1)
  @maxLength(80)
  name: string;

  @minLength(1)
  @maxLength(500)
  description: string;

  duration: Duration;
}

model MeetingType extends MeetingTypeInput {
  id: string;
}

model SlotDay {
  @doc("Дата по Москве в формате YYYY-MM-DD.")
  @pattern("^[0-9]{4}-[0-9]{2}-[0-9]{2}$")
  date: string;

  @doc("Время начала в ISO 8601 UTC с миллисекундами.")
  starts: utcDateTime[];
}

@minItems(14)
@maxItems(14)
model SlotDays is SlotDay[];

@doc("Пробелы по краям имени, почты и идентификатора типа удаляются перед проверкой.")
model BookingInput {
  typeId: string;

  @doc("Время начала в ISO 8601 UTC с миллисекундами.")
  start: utcDateTime;

  @minLength(1)
  @maxLength(80)
  name: string;

  @minLength(5)
  @maxLength(254)
  @pattern("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
  email: string;
}

model Booking extends BookingInput {
  id: string;

  @doc("Время окончания в ISO 8601 UTC с миллисекундами.")
  end: utcDateTime;
}

model ErrorMessage {
  message: string;
}

model ErrorResponse<Code extends int32> {
  @statusCode status: Code;
  @body body: ErrorMessage;
}

model Created<Body> {
  @statusCode status: 201;
  @body body: Body;
}

@route("/api/types")
@get
op listMeetingTypes(): MeetingType[];

@route("/api/types")
@post
op createMeetingType(@body input: MeetingTypeInput): Created<MeetingType> | ErrorResponse<400>;

@route("/api/slots")
@get
op listSlots(@query typeId: string): SlotDays | ErrorResponse<400> | ErrorResponse<404>;

@route("/api/bookings")
@post
op createBooking(@body input: BookingInput): Created<Booking> | ErrorResponse<400> | ErrorResponse<404> | ErrorResponse<409>;

@route("/api/bookings")
@get
op listBookings(): Booking[];
