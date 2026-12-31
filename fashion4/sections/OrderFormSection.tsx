"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { useStore } from "@/context/StoreContent";
import { API_BASE_URL } from "@/config/general.config";
import { useStorefrontSettings } from "@/components/StorefrontSettingsProvider";
import CartItemProduct from "./CartItemProduct";
import { useRouter } from "next/navigation";
import {
  FiAlertCircle,
  FiLock,
  FiShield,
  FiShoppingBag,
  FiTruck,
} from "react-icons/fi";
import {
  Product,
  FormErrors,
  ShippingOption,
  OrderApiData,
  Variant,
} from "@/types/ProductType";
import {
  findVariantBySize,
  formatProductTitle,
  getProductColorInfo,
  getProductImage,
  getProductPrices,
  getProductSizes,
} from "@/utils/productUtils";

interface OrderFormSectionProps {
  products?: Product[];
  apiProducts?: Product | Product[];
}

const englishCopy = (value: string, fallback: string) =>
  value.trim() && !/[\u0980-\u09FF]/.test(value) ? value : fallback;

const OrderFormSection = ({
  products: initialProducts,
  apiProducts,
}: OrderFormSectionProps) => {
  const settings = useStorefrontSettings();
  const router = useRouter();
  const { cartItems, setCartItems } = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isInitiateCheckoutFired, setIsInitiateCheckoutFired] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const addressInputRef = useRef<HTMLInputElement>(null);

  const orderTitle = englishCopy(settings.orderTitle, "Complete Your Order");
  const orderSubtitle = englishCopy(
    settings.orderSubtitle,
    "Choose your style, enter your delivery details, and pay only when your order arrives."
  );
  const buttonText = englishCopy(settings.orderButtonText, "Place My Order");

  const [shippingMethod, setShippingMethod] = useState("inside_dhaka");
  const shippingOptions: ShippingOption[] = [
    {
      id: "inside_dhaka",
      label: englishCopy(settings.dhakaCityLabel, "Inside Dhaka"),
      price: settings.dhakaCityPrice,
    },
    {
      id: "outskirts_dhaka",
      label: englishCopy(settings.dhakaSuburbsLabel, "Dhaka Suburbs"),
      price: settings.dhakaSuburbsPrice,
    },
    {
      id: "outside_dhaka",
      label: englishCopy(settings.outsideDhakaLabel, "Outside Dhaka"),
      price: settings.outsideDhakaPrice,
    },
  ];

  const getItemVariant = (item: Product): Variant | undefined => {
    return findVariantBySize(item, item.selectedSize);
  };

  const getItemUnitPrice = (item: Product) => {
    return getProductPrices(item, getItemVariant(item)).sellingPrice;
  };

  const totalPriceOfCartItems = () => {
    const selectedProducts = cartItems.filter((item) => !item.selectForOrder);
    return Math.round(
      selectedProducts.reduce((sum, item) => {
        return sum + getItemUnitPrice(item) * (item.quantity || 1);
      }, 0)
    );
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    if (errors.name) {
      setErrors((prev) => ({ ...prev, name: undefined }));
    }
    if (submitError) setSubmitError(null);

    if (!isInitiateCheckoutFired && typeof window !== "undefined") {
      const selectedProducts = cartItems.filter((item) => !item.selectForOrder);
      const subtotalValue = totalPriceOfCartItems();
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ ecommerce: null });
      window.dataLayer.push({
        event: "begin_checkout",
        ecommerce: {
          currency: "BDT",
          value: subtotalValue,
          items: selectedProducts.map((item, idx) => ({
            item_id: item.id,
            item_name:
              getProductColorInfo(
                item,
                idx,
                settings.brandName,
                settings.productSeries
              ).productTitle ||
              formatProductTitle(item.name?.en),
            price: getItemUnitPrice(item),
            quantity: item.quantity || 1,
            item_variant: item.selectedSize || "M",
          })),
        },
      });
      window.dataLayer.push({
        event: "initiate_checkout",
        currency: "BDT",
        value: subtotalValue,
      });
      setIsInitiateCheckoutFired(true);
    }
  };

  const setupProductsInCart = (prods: Product[]) => {
    if (!prods || prods.length === 0) return;

    const initialCart: Product[] = prods.map((prod, idx) => {
      const colorInfo = getProductColorInfo(
        prod,
        idx,
        settings.brandName,
        settings.productSeries
      );
      const sizes = getProductSizes(prod);
      const defaultSize = prod.selectedSize || sizes[0] || "M";
      const defaultVariant = findVariantBySize(prod, defaultSize);
      return {
        ...prod,
        quantity: 1,
        selectedSize: defaultSize,
        selectForOrder: idx === 0 ? false : true,
        selectedColor: colorInfo.name,
        selectedVariant: defaultVariant
          ? { ...defaultVariant, variantId: defaultVariant.id.toString() }
          : undefined,
      };
    });

    setCartItems(initialCart);
  };

  useEffect(() => {
    const prodsToUse =
      initialProducts ||
      (Array.isArray(apiProducts)
        ? apiProducts
        : apiProducts
        ? [apiProducts]
        : []);

    if (prodsToUse && prodsToUse.length > 0) {
      setupProductsInCart(prodsToUse);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProducts, apiProducts]);

  const selectTheProductForOrder = (_product: Product, index: number) => {
    if (index < 0 || index >= cartItems.length) return;
    if (submitError) setSubmitError(null);
    const updated = [...cartItems];
    updated[index].selectForOrder = !updated[index].selectForOrder;
    setCartItems(updated);
  };

  const shippingCharge =
    shippingOptions.find((opt) => opt.id === shippingMethod)?.price ??
    settings.dhakaCityPrice;

  const subtotal = totalPriceOfCartItems();
  const total = subtotal + shippingCharge;

  const validate = () => {
    const newErrors: FormErrors = {};

    if (!name.trim()) {
      newErrors.name = "Please enter your full name.";
    }

    const normalized = phone.replace(/\s|-/g, "");
    const bdPattern = /^(\+?8801[3-9]\d{8}|01[3-9]\d{8})$/;
    if (!bdPattern.test(normalized)) {
      newErrors.phone =
        "Enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).";
    }

    if (address.trim().length < 5) {
      newErrors.address =
        "Enter your complete delivery address, including area and district.";
    }

    setErrors(newErrors);

    if (newErrors.name && nameInputRef.current) {
      nameInputRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      nameInputRef.current.focus();
    } else if (newErrors.phone && phoneInputRef.current) {
      phoneInputRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      phoneInputRef.current.focus();
    } else if (newErrors.address && addressInputRef.current) {
      addressInputRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      addressInputRef.current.focus();
    }

    return Object.keys(newErrors).length === 0;
  };

  const handlePlaceOrder = async () => {
    setSubmitError(null);
    if (!validate()) return;

    const selectedProducts = cartItems.filter((item) => !item.selectForOrder);
    if (selectedProducts.length === 0) {
      setSubmitError("Please select at least one product to continue.");
      return;
    }

    const baseApi = API_BASE_URL;
    if (!baseApi) {
      setSubmitError(
        "Online ordering is temporarily unavailable. Please contact our support team."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const nameParts = name.trim().split(/\s+/);
      const firstName = nameParts[0] || "Customer";
      const lastName = nameParts.slice(1).join(" ") || ".";
      const cleanedPhone = phone.replace(/\s|-/g, "");
      const totalAmount = totalPriceOfCartItems() + shippingCharge;

      const sizeBreakdown = selectedProducts
        .map((p, idx) => {
          const variant = getItemVariant(p);
          const colorInfo = getProductColorInfo(
            p,
            idx,
            settings.brandName,
            settings.productSeries
          );
          const skuTag = variant?.sku ? `, SKU: ${variant.sku}` : "";
          return `${colorInfo.productTitle} (Color: ${
            p.selectedColor || colorInfo.name
          }, Size: ${p.selectedSize || "M"}${skuTag}, Qty: ${p.quantity || 1})`;
        })
        .join("; ");

      const fullNote = orderNote.trim()
        ? `[Selected Variants: ${sizeBreakdown}] - Note: ${orderNote.trim()}`
        : `[Selected Variants: ${sizeBreakdown}]`;

      const orderPayload: OrderApiData = {
        customer_id: settings.customerId,
        channel_id: settings.channelId,
        branch_id: settings.branchId,
        organization_id: settings.organizationId,
        amount_due: totalAmount,
        amount_paid: 0,
        amount_change: 0,
        billing_address: {
          first_name: firstName,
          last_name: lastName,
          phone: cleanedPhone,
          state: null,
          city: null,
          area: null,
          postcode: "",
          address: address.trim(),
          landmark: fullNote,
          type: "billing",
        },
        shipping_address: {
          first_name: firstName,
          last_name: lastName,
          phone: cleanedPhone,
          state: null,
          city: null,
          area: null,
          postcode: "",
          address: address.trim(),
          landmark: fullNote,
          type: "shipping",
        },
        payment: {
          intent: "sale",
          status: "unpaid",
          meta_data: [
            {
              provider: "Cash on Delivery",
              type: "cash",
              amount: totalAmount.toString(),
              payment_information: "Cash on Delivery",
              vouchers: [],
            },
          ],
        },
        purchasable: selectedProducts.map((prod) => {
          const variant = getItemVariant(prod);
          const variantId = variant?.id || prod.id;
          const unitPriceObj = variant?.unit_prices?.[0];
          const resolvedUomId = unitPriceObj?.uom_id ?? settings.uomId;
          const resolvedUomCode =
            unitPriceObj?.uom?.abbreviation ?? settings.uomCode;
          return {
            id: Number(variantId),
            quantity: prod.quantity || 1,
            discount_should_apply: true,
            order_quantity: prod.quantity || 1,
            uom_id: Number(resolvedUomId),
            uom: resolvedUomCode,
            order_uom_id: Number(resolvedUomId),
            order_uom: resolvedUomCode,
            batch_id: null,
          };
        }),
        meta_data: {
          additional_amount_breakdown: [
            {
              key: "additional_amount",
              title: "Shipping Charge",
              amount: shippingCharge,
              currency_code: "BDT",
            },
          ],
          note: fullNote,
          branch_id: settings.branchId,
          organization_id: settings.organizationId,
        },
      };

      const response = await fetch(`${baseApi}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderPayload),
      });

      const result = await response.json().catch(() => ({}));

      if (response.ok) {
        const orderNumber =
          result?.data?.order_number ||
          result?.order_number ||
          result?.data?.id ||
          result?.id ||
          Date.now().toString();

        if (typeof window !== "undefined") {
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ ecommerce: null });
          window.dataLayer.push({
            event: "purchase",
            ecommerce: {
              transaction_id: String(orderNumber),
              value: totalAmount,
              currency: "BDT",
              tax: 0,
              shipping: shippingCharge,
              items: selectedProducts.map((item, idx) => ({
                item_id: item.id,
                item_name:
                  getProductColorInfo(
                    item,
                    idx,
                    settings.brandName,
                    settings.productSeries
                  ).productTitle ||
                  item.name?.en ||
                  "Product",
                price: getItemUnitPrice(item),
                quantity: item.quantity || 1,
                item_variant: item.selectedSize || "M",
              })),
            },
          });
        }

        setName("");
        setPhone("");
        setAddress("");
        setOrderNote("");
        setErrors({});
        setSubmitError(null);
        setCartItems([]);
        setShippingMethod("inside_dhaka");

        router.push(
          `/order-complete?orderNumber=${encodeURIComponent(
            orderNumber
          )}&message=${encodeURIComponent(result?.message || "")}`
        );
      } else {
        let detailedError = "";
        if (result?.errors && typeof result.errors === "object") {
          detailedError = Object.values(result.errors)
            .map((err) => (Array.isArray(err) ? err.join(", ") : String(err)))
            .join(" | ");
        }
        const errorMessage =
          detailedError ||
          result?.message ||
          result?.error ||
          result?.detail ||
          "We could not place your order.";
        setSubmitError(englishCopy(
          `We could not place your order (${response.status}): ${errorMessage}`,
          "We could not place your order. Please try again or contact our support team."
        ));
      }
    } catch (error) {
      console.error("Order error:", error);
      setSubmitError(
        "We could not submit your order. Check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedItems = cartItems.filter((item) => !item.selectForOrder);

  return (
    <section
      id="order"
      className="section-y scroll-mt-16 bg-gradient-to-b from-white via-frost-100/70 to-white"
    >
      <div className="container-x max-w-6xl">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <h2 className="section-heading">{orderTitle}</h2>
          <p className="section-subtitle mt-2 font-medium">{orderSubtitle}</p>
        </div>

        {/* Step 1: Select Color & Size */}
        <div className="mb-8 sm:mb-10 rounded-2xl border border-ink/10 bg-white p-4 shadow-lg shadow-ink/5 sm:p-6">
          <div className="flex items-start gap-3 mb-5">
            <span className="w-8 h-8 rounded-[5px] bg-obsidian-900 text-white font-latin text-xs font-bold flex items-center justify-center shrink-0">
              01
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg sm:text-xl font-semibold text-obsidian-900 font-display">
                  Choose Your Color & Size
                </h3>
                <span className="shrink-0 rounded-full bg-frost-100 px-3 py-1 text-xs font-body font-medium text-ink-600">
                  {selectedItems.length} {selectedItems.length === 1 ? "item" : "items"} selected
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-ink-500 font-body">
                Select a size and adjust the quantity for each product below.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {cartItems && cartItems.length > 0 ? (
              cartItems.map((product, index) => (
                <CartItemProduct
                  key={`${product.id}-${index}`}
                  product={product}
                  productIndex={index}
                  selectTheProductForOrder={selectTheProductForOrder}
                />
              ))
            ) : (
              <div className="lg:col-span-2 p-8 text-center text-ink-400 font-body rounded-xl border border-ink/10 bg-frost-50">
                Loading products...
              </div>
            )}
          </div>
        </div>

        {/* Step 2 & 3: Billing Form & Sticky Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-lg shadow-ink/5 sm:p-7">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-7 h-7 rounded-[5px] bg-obsidian-900 text-white font-latin text-xs font-bold flex items-center justify-center shrink-0">
                  02
                </span>
                <h3 className="text-lg sm:text-xl font-semibold text-obsidian-900 font-display">
                  Delivery Information
                </h3>
              </div>
              <p className="mb-5 text-sm font-medium text-ink-500 font-body">
                Enter your contact details and full delivery address.
              </p>

              <div className="space-y-4">
                <div>
                  <label htmlFor="name" className="form-label">
                    Full name <span className="text-red-600">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={handleNameChange}
                    className={`form-input !rounded-xl ${
                      errors.name ? "form-input-error" : ""
                    }`}
                  />
                  {errors.name && (
                    <span className="form-error">* {errors.name}</span>
                  )}
                </div>

                <div>
                  <label htmlFor="phone" className="form-label">
                    Mobile number <span className="text-red-600">*</span>
                  </label>
                  <input
                    ref={phoneInputRef}
                    id="phone"
                    type="tel"
                    placeholder="01XXXXXXXXX"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) {
                        setErrors((prev) => ({ ...prev, phone: undefined }));
                      }
                    }}
                    className={`form-input !rounded-xl font-latin ${
                      errors.phone ? "form-input-error" : ""
                    }`}
                  />
                  {errors.phone && (
                    <span className="form-error">* {errors.phone}</span>
                  )}
                </div>

                <div>
                  <label htmlFor="address" className="form-label">
                    Delivery address <span className="text-red-600">*</span>
                  </label>
                  <input
                    ref={addressInputRef}
                    id="address"
                    type="text"
                    placeholder="House, road, area, thana, and district"
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (errors.address) {
                        setErrors((prev) => ({
                          ...prev,
                          address: undefined,
                        }));
                      }
                    }}
                    className={`form-input !rounded-xl ${
                      errors.address ? "form-input-error" : ""
                    }`}
                  />
                  {errors.address && (
                    <span className="form-error">* {errors.address}</span>
                  )}
                </div>

                <div>
                  <label htmlFor="orderNote" className="form-label text-ink-600">
                    Order note (optional)
                  </label>
                  <input
                    id="orderNote"
                    type="text"
                    placeholder="Delivery time or any special instructions"
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    className="form-input !rounded-xl"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-lg shadow-ink/5 sm:p-7">
              <div className="flex items-center gap-2.5 mb-4">
                <FiTruck className="w-5 h-5 text-brand-500" />
                <h3 className="text-lg sm:text-xl font-semibold text-obsidian-900 font-display">
                  Delivery Area & Fee
                </h3>
              </div>
              <p className="mb-4 text-sm font-medium text-ink-500 font-body">
                Choose the delivery area that applies to your address.
              </p>

              <div className="rounded-[5px] overflow-hidden border border-ink/15 divide-y divide-ink/10">
                {shippingOptions.map((opt) => {
                  const isActive = shippingMethod === opt.id;
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => setShippingMethod(opt.id)}
                      className={`w-full p-4 flex items-center justify-between cursor-pointer transition-colors text-left ${
                        isActive
                          ? "bg-brand-50/70 border-l-4 border-l-brand-500"
                          : "bg-white hover:bg-frost-50 border-l-4 border-l-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-4 h-4 rounded-[5px] border-2 flex items-center justify-center ${
                            isActive
                              ? "border-brand-500 bg-brand-500"
                              : "border-ink-400 bg-white"
                          }`}
                        >
                          {isActive && (
                            <div className="w-1.5 h-1.5 rounded-[1px] bg-white" />
                          )}
                        </div>
                        <span className="font-body text-sm sm:text-base text-obsidian-900 font-medium">
                          {opt.label}
                        </span>
                      </div>
                      <span className="font-latin font-bold text-sm sm:text-base text-obsidian-900">
                        BDT {opt.price.toLocaleString("en-US")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Sticky order summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-xl shadow-ink/10">
              <div className="flex items-center justify-between bg-gradient-to-r from-obsidian-900 to-obsidian-800 px-5 py-4 text-white">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-[5px] bg-brand-500 text-white font-latin text-xs font-bold flex items-center justify-center shrink-0">
                    03
                  </span>
                  <span className="font-display font-semibold text-base">
                    Order Summary
                  </span>
                </div>
                <span className="text-xs font-medium text-frost-300 font-body">
                  {selectedItems.length} {selectedItems.length === 1 ? "item" : "items"}
                </span>
              </div>

              <div className="p-5 divide-y divide-ink/10 max-h-64 overflow-y-auto">
                {selectedItems.length > 0 ? (
                  selectedItems.map((item, idx) => {
                    const colorInfo = getProductColorInfo(
                      item,
                      idx,
                      settings.brandName,
                      settings.productSeries
                    );
                    return (
                      <div
                        key={`${item.id}-${idx}`}
                        className="py-3 first:pt-0 last:pb-0 flex items-center gap-3"
                      >
                        <div className="relative w-12 h-14 rounded-[5px] overflow-hidden bg-obsidian-800 border border-ink/15 shrink-0">
                          <Image
                            src={getProductImage(item, idx)}
                            alt={colorInfo.productTitle}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-display font-semibold text-sm text-obsidian-900 truncate">
                            {colorInfo.productTitle}
                          </p>
                          <p className="font-body text-xs font-medium text-ink-500 mt-0.5">
                            Size:{" "}
                            <span className="font-latin font-semibold text-ink-700">
                              {item.selectedSize || "M"}
                            </span>{" "}
                            ×{" "}
                            <span className="font-latin font-semibold text-ink-700">
                              {item.quantity || 1}
                            </span>
                          </p>
                        </div>
                        <div className="font-latin font-bold text-sm sm:text-base text-obsidian-900 shrink-0">
                          BDT{" "}
                          {Math.round(
                            getItemUnitPrice(item) * (item.quantity || 1)
                          ).toLocaleString("en-US")}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-6 text-center text-sm font-medium font-body text-ink-400">
                    No products selected yet.
                  </div>
                )}
              </div>

              <div className="bg-frost-50 p-5 border-t border-ink/10 space-y-2.5 font-body">
                <div className="flex items-center justify-between text-sm font-medium text-ink-600">
                  <span>Subtotal</span>
                  <span className="font-latin font-semibold text-obsidian-900 text-base">
                    BDT {subtotal.toLocaleString("en-US")}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm font-medium text-ink-600">
                  <span>Delivery fee</span>
                  <span className="font-latin font-semibold text-obsidian-900 text-base">
                    BDT {shippingCharge.toLocaleString("en-US")}
                  </span>
                </div>

                <div className="pt-3 border-t border-ink/15 flex items-center justify-between text-obsidian-900">
                  <span className="font-display font-semibold text-base sm:text-lg">
                    Total
                  </span>
                  <span className="font-latin text-2xl sm:text-[28px] font-bold text-obsidian-900 leading-none">
                    BDT {total.toLocaleString("en-US")}
                  </span>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-emerald-50/80 border-t border-emerald-700/15 flex items-start gap-2.5 text-xs sm:text-sm font-medium text-emerald-950 font-body">
                <FiShield className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Cash on delivery</p>
                  <p className="text-emerald-900/80 text-xs font-medium">
                    No payment upfront — pay after your order arrives.
                  </p>
                </div>
              </div>

              <div className="p-5 bg-white border-t border-ink/10">
                {submitError && (
                  <div className="mb-3.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 font-body flex items-start gap-2 sm:text-sm">
                    <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                <button
                  id="orderSubmitBtn"
                  type="button"
                  disabled={isSubmitting}
                  onClick={handlePlaceOrder}
                  className="btn btn-primary h-14 w-full rounded-xl text-base shadow-lg shadow-brand-500/20 sm:text-lg"
                >
                  {isSubmitting ? (
                    <svg
                      className="animate-spin h-5 w-5 text-white shrink-0"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                  ) : (
                    <FiShoppingBag className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {isSubmitting ? "Placing your order..." : buttonText}
                  </span>
                </button>

                <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-medium text-ink-500 font-body">
                  <FiLock className="w-3 h-3 text-ink-400" />
                  <span>Your information is private and secure.</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OrderFormSection;
