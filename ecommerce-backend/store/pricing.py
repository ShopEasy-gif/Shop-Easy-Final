from decimal import Decimal


def calculate_totals(entries):
    subtotal = sum(
        (Decimal(str(entry["price"])) * entry["quantity"] for entry in entries),
        Decimal("0.00"),
    )
    tax = subtotal * Decimal("0.18")
    delivery_fee = (
        Decimal("0.00")
        if subtotal == Decimal("0.00") or subtotal > Decimal("50")
        else Decimal("5.00")
    )
    discount = Decimal("20.00") if subtotal > Decimal("200") else Decimal("0.00")
    total = subtotal + tax + delivery_fee - discount

    return {
        "subtotal": subtotal.quantize(Decimal("0.01")),
        "tax": tax.quantize(Decimal("0.01")),
        "delivery_fee": delivery_fee.quantize(Decimal("0.01")),
        "discount": discount.quantize(Decimal("0.01")),
        "total": total.quantize(Decimal("0.01")),
    }
