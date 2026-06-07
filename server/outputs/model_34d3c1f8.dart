class Address {
  String? city;
  int? zip;

  Address({this.city, this.zip, });

  Address.fromJson(Map<String, dynamic> json) {
    city = json['city'];
    zip = json['zip'];
  }

  Map<String, dynamic> toJson() {
    final Map<String, dynamic> data = new Map<String, dynamic>();
    data['city'] = this.city;
    data['zip'] = this.zip;
    return data;
  }
}

class TestModel {
  String? name;
  int? age;
  Address? address;

  TestModel({this.name, this.age, this.address, });

  TestModel.fromJson(Map<String, dynamic> json) {
    name = json['name'];
    age = json['age'];
    address = json['address'] != null ? Address.fromJson(json['address']) : null;
  }

  Map<String, dynamic> toJson() {
    final Map<String, dynamic> data = new Map<String, dynamic>();
    data['name'] = this.name;
    data['age'] = this.age;
    if (this.address != null) {
      data['address'] = this.address!.toJson();
    }
    return data;
  }
}